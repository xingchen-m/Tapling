// node prototypes/p0/check.mjs [output.html]
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { chromiumShell } from '../../scripts/headless.mjs'

const executablePath = chromiumShell()
assert.match(executablePath, /chrome-headless-shell(\.exe)?$/)
const browser = await chromium.launch({ executablePath, headless: true })
const url = pathToFileURL(resolve(process.argv[2] ?? 'dist/p0.html')).href
const keys = ['1','2','3','4','5','6','7','q','e','r','Space','a','d','s','w']
const errors = []

async function check(fallback) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } })
  page.setDefaultTimeout(5000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', req => { if (!req.url().startsWith('file:')) errors.push(req.url()) })
  await page.addInitScript(force2D => {
    if (force2D) {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (id, ...args) {
        return id === 'webgl' ? null : get.call(this, id, ...args)
      }
    } else {
      const upload = WebGLRenderingContext.prototype.bufferSubData
      window.geometry = { original: {}, peach: {} }
      WebGLRenderingContext.prototype.bufferSubData = function (target, offset, data) {
        const mesh = window.geometry[this.canvas.id]
        if (data.length === 56) mesh.arm = Array.from(data.slice(2, -2))
        if (data.length === 104) mesh.strip = Array.from(data)
        return upload.call(this, target, offset, data)
      }
    }
  }, fallback)
  await page.goto(url)
  await page.waitForSelector('#peach[data-ready]')
  const canvas = page.locator('#original')
  assert.deepEqual(await page.locator('canvas[data-ready]').evaluateAll(
    items => items.map(c => [c.id, c.width, c.height]),
  ), [['original', 612, 352], ['peach', 612, 352]])
  assert.equal(await page.locator('button, input, select').count(), 0)
  await page.evaluate(fallback => {
    const sheet = document.createElement('canvas')
    sheet.width = 612
    sheet.height = 352
    const ctx = sheet.getContext('2d', { willReadFrequently: true })
    function read(id) {
      ctx.clearRect(0, 0, 612, 352)
      ctx.drawImage(document.getElementById(id), 0, 0)
      return ctx.getImageData(0, 0, 612, 352).data
    }
    window.comparePair = () => {
      const a = read('original'), b = read('peach')
      let changed = 0
      for (let i = 0; i < a.length; i += 4) {
        // 2D 抗锯齿对纯黑与彩色描边有 1/255 的舍入差。透明边界始终严格匹配。
        const left = a[i + 3], right = b[i + 3]
        if ((!left !== !right) || Math.abs(left - right) > (fallback ? 1 : 0)) {
          throw Error(`轮廓透明度不一致，像素 ${i / 4}，${left} / ${right}`)
        }
        if (a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2]) continue
        changed++
      }
      if (changed < 30000) throw Error('桃桃毛色未应用')
    }
  }, fallback)
  const settle = () => page.evaluate(async () => {
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
    window.comparePair()
  })
  const snapshot = async () => {
    await settle()
    return canvas.evaluate(c => c.toDataURL())
  }
  const initial = await snapshot()

  if (!fallback) {
    const sprites = await page.evaluate(() => JSON.parse(document.getElementById('sprites').textContent))
    assert.equal(Object.keys(sprites).length, 41)
    for (const [name, data] of Object.entries(sprites)) {
      const bytes = await readFile(new URL('./mver/img/standard/' + name + '.png', import.meta.url))
      assert.equal(bytes.toString('base64') === data, true, name)
    }
  }

  // 独立合成原版键盘侧，逐像素验证按键和手掌映射。去掉 WebGL 舍入引起的极小色差。
  await page.evaluate(async () => {
    const bytes = JSON.parse(document.getElementById('sprites').textContent)
    const src = {}
    for (const [name, data] of Object.entries(bytes)) {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      src[name] = image
    }
    await Promise.all(Object.values(src).map(img => img.decode()))
    const tmp = document.createElement('canvas')
    tmp.width = 612
    tmp.height = 352
    const ctx = tmp.getContext('2d', { willReadFrequently: true })
    function pixels(layers) {
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, 612, 352)
      for (const img of layers) ctx.drawImage(img, 0, 0)
      return ctx.getImageData(270, 0, 342, 352).data
    }
    window.compare = (lit, hand) => {
      const paw = src[hand < 0 ? 'up' : 'hand/' + hand]
      const expected = pixels([src.mousebg, ...lit.map(i => src['keyboard/' + i]), paw])
      const actual = pixels([document.getElementById('original')])
      const peach = pixels([document.getElementById('peach')])
      ctx.clearRect(0, 0, 612, 352)
      ctx.drawImage(paw, 0, 0)
      const mask = ctx.getImageData(270, 0, 342, 352).data
      let bad = 0
      for (let i = 0; i < actual.length; i++) if (Math.abs(actual[i] - expected[i]) > 3) bad++
      // 原始掌缘有半透明像素，按原图的透明度排除遮挡部分，再校验露出的键盘和灯光。
      for (let y = 220; y < 352; y++) {
        for (let x = 285; x < 490; x++) {
          if (y < 159 + x * 108 / 612) continue
          const i = (y * 342 + x - 270) * 4
          if (mask[i + 3]) continue
          for (let ch = 0; ch < 3; ch++) if (peach[i + ch] !== actual[i + ch]) bad++
        }
      }
      return bad
    }
  })
  async function verify(lit, hand) {
    await settle()
    const diff = await page.evaluate(([l,h]) => window.compare(l,h), [lit,hand])
    assert.equal(diff, 0, 'unexpected layer pixels for ' + lit + ' / ' + hand + ': ' + diff)
  }
  await verify([], -1)
  for (const [i, code] of keys.entries()) {
    await page.keyboard.down(code)
    await verify([i], i)
    await page.keyboard.up(code)
  }
  await verify([], -1)
  await page.keyboard.down('w')
  await verify([14], 14)
  await page.keyboard.down('a')
  await verify([11, 14], 11)
  await page.keyboard.down('w')
  await verify([11, 14], 11)
  await page.keyboard.up('a')
  await verify([14], 14)
  await page.keyboard.up('w')
  await page.keyboard.down('z')
  assert.ok(initial === await snapshot(), 'an unbound key should leave the frame unchanged')
  await page.keyboard.up('z')
  for (const code of ['Numpad1', 'Numpad2', 'Numpad3', 'Numpad4']) {
    await page.keyboard.press(code, { delay: 55 })
    assert.ok(initial !== await snapshot(), code)
    await page.keyboard.press('Quote', { delay: 55 })
    assert.ok(initial === await snapshot(), 'clear expression')
  }

  const corners = new Set()
  // 用独立的 de Casteljau 求值校对第 6、12、18 个采样点（下标从零开始）。
  const references = [
    [0, 0, 89.037509, 174.430226, 56.370022, 222.612759, 110.831419, 239.362468],
    [999, 0, 141.70399, 216.017992, 172.707218, 270.971648, 200.916235, 240.160396],
    [999, 699, 170.184332, 189.456134, 216.160178, 220.425157, 229.268321, 196.187413],
    [0, 699, 118.903924, 146.689078, 95.611972, 183.553555, 138.476284, 210.138509],
    [500, 350, 132.026677, 180.393032, 142.739849, 225.498551, 184.287156, 216.464822],
  ]
  for (const [x, y, ...expected] of references) {
    await page.mouse.move(x, y)
    corners.add(await snapshot())
    if (fallback) continue
    const { original, peach } = await page.evaluate(() => window.geometry)
    assert.deepEqual(peach, original, '两栏手臂顶点或描边不同')
    const { arm, strip } = original
    assert.deepEqual(arm.slice(0, 2), [173,109])
    assert.deepEqual(arm.slice(-2), [220,178])
    assert.ok(arm.every(Number.isFinite))
    const actual = [6, 12, 18].flatMap(i => arm.slice(i * 2, i * 2 + 2))
    assert.ok(expected.every((v, i) => Math.abs(v - actual[i]) < .0001), 'curve mismatch at ' + [x, y])
    for (let i = 0; i < 26; i++) {
      const [ax,ay,bx,by] = strip.slice(i*4, i*4+4)
      assert.ok(Math.abs(Math.hypot(ax-bx, ay-by) - (6 - .08*i)) < .0001)
    }
  }
  assert.equal(corners.size, 5)
  assert.ok(initial === await snapshot(), 'cursor should return to center')
  const buttons = new Set()
  const peachButtons = new Set()
  for (const button of ['left','right']) {
    await page.mouse.down({button})
    buttons.add(await snapshot())
    peachButtons.add(await page.locator('#peach').evaluate(c => c.toDataURL()))
    await page.mouse.up({button})
    assert.ok(initial === await snapshot())
  }
  assert.equal(buttons.size, 2)
  for (const mask of [8,16]) {
    await page.evaluate(buttons => window.dispatchEvent(new MouseEvent('mousedown', {buttons})), mask)
    buttons.add(await snapshot())
    peachButtons.add(await page.locator('#peach').evaluate(c => c.toDataURL()))
  }
  assert.equal(buttons.size, 3)
  assert.equal(peachButtons.size, 3)
  await page.keyboard.down('a')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.ok(initial === await snapshot())
  await page.setViewportSize({width: 375, height: 600})
  assert.ok(await page.evaluate(() => {
    const [left, right] = [...document.querySelectorAll('canvas')].map(c => c.getBoundingClientRect())
    return document.body.scrollWidth <= innerWidth && left.top === right.top && left.right < right.left
  }))
  await page.close()
}

try {
  await check(false)
  await check(true)
  assert.deepEqual(errors, [])
  console.log('OK · Mver + 桃桃 · WebGL + 2D · 41 layers, 15 keys, chords, faces, mouse, matching alpha and arm geometry')
} finally {
  await browser.close()
}
