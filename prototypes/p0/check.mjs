// node prototypes/p0/check.mjs [built file]
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { chromiumShell } from '../../scripts/headless.mjs'

const executablePath = chromiumShell()
assert.match(executablePath, /chrome-headless-shell(\.exe)?$/)
const browser = await chromium.launch({ executablePath, headless: true })
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: {width: 1140, height: 820} })
  page.setDefaultTimeout(3500)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', req => { if (!req.url().startsWith('file:')) errors.push(req.url()) })
  await page.goto(pathToFileURL(resolve(process.argv[2] ?? 'dist/p0.html')).href)
  const slider = page.locator('#timeline')
  const seek = frame => slider.evaluate((el, n) => {
    el.value = n
    el.dispatchEvent(new Event('input'))
  }, frame)
  const frames = () => page.locator('canvas').evaluateAll(cs => cs.map(c => c.toDataURL()))
  const read = text => page.waitForFunction(t => document.querySelector('#keys').textContent.includes(t), text)
  const initial = await frames()
  assert.equal(new Set(initial).size, 3)
  assert.equal(await page.locator('#play').getAttribute('aria-label'), '播放')
  await seek(218)
  const hit = await frames()
  for (const [i, val] of initial.entries()) assert.notEqual(val === hit[i], true)
  await seek(784)
  await read('挥爪')
  await seek(799)
  await read('A')
  await seek(218)
  assert.ok(hit.every((s,i) => s.length > 5000 && initial[i].length > 5000))
  const again = await frames()
  assert.ok(hit.every((s,i) => s === again[i]), 'A seek must reproduce the exact same three frames')
  await page.click('#back')
  assert.equal(await slider.inputValue(), '217')
  await page.click('#next')
  assert.equal(await slider.inputValue(), '218')
  await page.click('#actual')
  assert.equal(await page.locator('canvas').first().evaluate(c => c.offsetWidth), 260)
  await page.click('#fx')
  const noFX = await frames()
  assert.ok(hit.every((s,i) => s !== noFX[i]))
  const skins = await page.locator('#skin option').evaluateAll(items => items.map(o => o.value))
  assert.equal(skins.length, 20)
  for (const value of skins) {
    await page.selectOption('#skin', value)
    await seek(0)
    await seek(401)
    await seek(617)
  }
  await page.selectOption('#speed', '.5')
  await page.click('#loop')
  await seek(538)
  await page.click('#play')
  await page.waitForFunction(() => Number(document.querySelector('#timeline').value) < 400)
  assert.ok(Number(await slider.inputValue()) >= 360)
  await page.click('#live')
  await page.click('#hello')
  await read('挥爪')
  await page.keyboard.down('a')
  await read('A')
  const pad = await page.locator('#pad').boundingBox()
  await page.mouse.move(pad.x+10, pad.y+20)
  await page.mouse.down()
  await page.mouse.move(pad.x+pad.width-8, pad.y+50)
  await read('左键')
  assert.match(await page.textContent('#keys'), /A/)
  await page.mouse.up()
  await page.keyboard.up('a')
  await read('待机')
  await page.locator('button[aria-label=KeyF]').click()
  await read('F')
  await read('待机')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#auto').getAttribute('aria-pressed'), 'true')
  for (const width of [320, 390, 720, 960, 1280]) {
    await page.setViewportSize({width, height: 720})
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth), 'overflow at '+width)
  }
  assert.deepEqual(errors, [])
  console.log('OK · three views, exact replay, frame steps, 20 skins, loop, input and responsive layout')
} finally {
  await browser.close()
}
