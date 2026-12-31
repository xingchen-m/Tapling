// node prototypes/p1/check.mjs [p1.html] [p0.html]
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { chromiumShell } from '../../scripts/headless.mjs'

const executablePath = chromiumShell()
assert.match(executablePath, /chrome-headless-shell(\.exe)?$/)
const url = (file) => pathToFileURL(resolve(file)).href
const next = url(process.argv[2] ?? 'dist/p1.html')
const original = url(process.argv[3] ?? 'dist/p0.html')
const browser = await chromium.launch({ executablePath, headless: true })
const errors = []
const profile = { width: 1280, height: 800 }
const codes = ['1','2','3','4','5','6','7','q','e','r','Space','a','d','s','w']
const stops = ['双爪抬起', '左拍', '右拍', '双拍', '鼠标近端', '鼠标远端', 'W + A', '键鼠同按']

async function open(file, fallback) {
  const page = await browser.newPage({ viewport: profile, reducedMotion: 'reduce' })
  page.setDefaultTimeout(6500)
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('request', req => {
    if (!req.url().startsWith('file:') && !req.url().startsWith('data:')) errors.push(req.url())
  })
  if (fallback) await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (id, ...args) {
      return id === 'webgl' ? null : context.call(this, id, ...args)
    }
  })
  await page.goto(file)
  await page.waitForSelector(file === original ? '#peach[data-ready]' : 'body[data-ready]')
  return page
}

const settle = p => p.evaluate(async () => {
  for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
})

async function frames(page, ids) {
  const bytes = await page.evaluate(names =>
    names.map(name => document.getElementById(name).toDataURL()), ids)
  return bytes.map(image => createHash('sha256').update(image).digest('hex'))
}

const tableIds = ['wood-white', 'wood-peach', 'bongo-white', 'bongo-peach']
const pcIds = ['pc-white','pc-peach']
const tables = p => frames(p, tableIds)
const keys = p => frames(p, pcIds)
const cue = (p, i) => p.locator('#stops button').nth(i).click()

// 两个文件分别实际接收相同的按键和移动输入。逐帧比较完整原始画布，包含边缘和设备。
async function replay(page, p0) {
  const ids = p0 ? ['original','peach'] : pcIds
  const result = {}
  async function capture(id) {
    await settle(page)
    result[id] = await frames(page, ids)
  }
  if (!p0) await page.click('#live')
  await capture('center')
  for (const code of codes) {
    await page.keyboard.down(code)
    await capture(code)
    await page.keyboard.up(code)
  }
  await page.keyboard.down('w')
  await settle(page)
  await page.keyboard.down('a')
  await capture('wa')
  await page.keyboard.down('w')
  await capture('repeat')
  assert.deepEqual(result.wa, result.repeat)
  await page.keyboard.up('a')
  await capture('backToW')
  assert.deepEqual(result.w, result.backToW)
  await page.keyboard.up('w')
  await settle(page)
  for (const code of ['Numpad1', 'Numpad2', 'Numpad3', 'Numpad4']) {
    await page.keyboard.down(code)
    await capture(code)
    await page.keyboard.up(code)
    await page.keyboard.down('Quote')
    await settle(page)
    await page.keyboard.up('Quote')
    await settle(page)
  }
  for (const [x, y] of [[0, 0], [1279, 0], [1279, 799], [0, 799], [640, 400]]) {
    await page.mouse.move(x, y)
    await capture([x, y].join('/'))
  }
  await page.keyboard.down('w')
  await settle(page)
  await page.keyboard.down('a')
  for (const button of ['left', 'right']) {
    await page.mouse.down({ button })
    await capture('click-' + button)
    await page.mouse.up({ button })
  }
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await capture('blur')
  assert.deepEqual(result.blur, result.center)
  await page.keyboard.up('a')
  await page.keyboard.up('w')
  return result
}

async function checkBodies(page) {
  return page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 612
    canvas.height = 352
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    // 右爪形状随键位变化，用已加载的原始手掌图层精确排除遮挡，保留爪旁的脸部像素。
    const sprites = JSON.parse(document.getElementById('sprites').textContent)
    const palms = Object.keys(sprites).filter(k => k === 'up' || k.startsWith('hand/'))
    await Promise.all(palms.map(async k => {
      const palm = new Image()
      palm.src = 'data:image/png;base64,' + sprites[k]
      await palm.decode()
      ctx.drawImage(palm, 0, 0)
    }))
    const covered = ctx.getImageData(0, 0, 612, 352).data
    const pixels = id => {
      ctx.clearRect(0, 0, 612, 352)
      ctx.drawImage(document.getElementById(id), 0, 0)
      return ctx.getImageData(0, 0, 612, 352).data
    }
    const rows = {}
    for (const skin of ['white', 'peach']) {
      const pc = pixels('pc-' + skin)
      for (const table of ['wood', 'bongo']) {
        const cell = pixels(table + '-' + skin)
        rows[table + skin] = cell
        // 耳尖、头顶、五官及右侧脸颊不含活动的手掌和下方设备。
        for (let y = 0; y < 210; y++) for (let x = 190; x < 490; x++) {
          if (y >= 95 && x < 226) continue
          if (y > 142 + x * 108 / 612) continue
          // 左鼓顶边比桌沿高，后沿遮住下巴下方的一小片毛色。
          if (table === 'bongo' && ((x - 187) / 107) ** 2 + ((y - 216) / 41) ** 2 <= 1) continue
          const i = (y * 612 + x) * 4
          if (covered[i + 3]) continue
          const a = pc[i + 3], b = cell[i + 3]
          if (Math.abs(a - b) > 2) throw Error('外轮廓变化 ' + [table, skin, x, y, a, b])
          if (a < 252) continue
          for (let c = 0; c < 3; c++) if (Math.abs(pc[i+c] - cell[i+c]) > 3)
            throw Error('基础造型变化 ' + [table,skin,x,y,c,pc[i+c],cell[i+c]])
        }
        // 左颊至掌根不能透背景，保留无色透明背景的桌宠也能用。
        for (let y = 111; y < 178; y++) for (let x = 176; x < 220; x++) {
          if (cell[(y * 612 + x) * 4 + 3] < 245) throw Error('肩部缺口 ' + [table, skin, x, y])
        }
      }
    }
    for (const desk of ['wood','bongo']) {
      const a = rows[desk + 'white'], b = rows[desk + 'peach']
      for (let i = 3; i < a.length; i += 4) {
        if (Math.abs(a[i]-b[i]) > 1) throw Error('换肤后边缘变化 ' + [desk,(i-3)/4,a[i],b[i]])
      }
    }
    return true
  })
}
async function viewChecks(p, reference) {
  assert.equal(await p.locator('canvas').count(), 6)
  const poses = []
  for (let i = 0; i < stops.length; i++) {
    await cue(p, i)
    assert.equal(await p.locator('#stops [aria-pressed=true]').innerText(), stops[i])
    await checkBodies(p)
    poses.push(await tables(p))
    if (i === 0) assert.deepEqual(await keys(p), reference.center)
    if (i === 2) assert.deepEqual(await keys(p), reference.d)
    if (i === 6) assert.deepEqual(await keys(p), reference.wa)
    if (i === 7) assert.deepEqual(await keys(p), reference['click-left'])
  }
  for (let col = 0; col < 4; col++) {
    assert.equal(new Set(poses.slice(0,4).map(arr => arr[col])).size, 4, '缺少拍击姿态')
    assert.equal(poses[0][col], poses[4][col])
    assert.equal(poses[0][col], poses[5][col])
  }
  const snapshot = await frames(p, [...tableIds, ...pcIds])
  await p.click('#guide')
  assert.ok(await p.locator('body[data-guide]').count())
  await p.click('#bongo')
  assert.equal(await p.locator('canvas:visible').count(), 2)
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('canvas:visible').count(), 6)
  await p.click('#pet')
  for (const width of await p.locator('canvas').evaluateAll(cs => cs.map(c => c.getBoundingClientRect().width)))
    assert.equal(width, 260)
  await p.click('#fit')
  await p.click('#guide')
  assert.deepEqual(await frames(p, [...tableIds,...pcIds]), snapshot)
  await p.click('#next')
  assert.deepEqual(await tables(p), poses[0])
  await p.click('#prev')
  assert.deepEqual(await tables(p), poses[7])
  await p.click('#speed')
  assert.equal(await p.innerText('#speed'), '0.5×')
  await cue(p, 0)
  await p.click('#toggle')
  await p.waitForFunction(() => document.getElementById('track').valueAsNumber > 100)
  await p.click('#toggle')
  const t = await p.inputValue('#track')
  await settle(p)
  assert.equal(await p.inputValue('#track'), t)
  const seek = ms => p.locator('#track').fill(String(ms))
  await seek(3200)
  assert.deepEqual(await tables(p), poses[3], '拖动进度条应落在双拍')
  for (const [i, index] of [1, 2, 1, 2].entries()) {
    await seek(3980 + i * 250)
    assert.deepEqual(await tables(p), poses[index], '连拍落爪')
    await seek(4130 + i * 250)
    assert.deepEqual(await tables(p), poses[0], '连拍抬爪')
  }
  await seek(11250)
  assert.deepEqual(await keys(p), reference.w, '组合键松开应退回 W')
  await seek(11999)
  assert.deepEqual(await keys(p), reference.center)
  for (const [code, index] of [['a',1],['d',2],['Space',3]]) {
    await p.keyboard.down(code)
    await settle(p)
    assert.deepEqual(await tables(p), poses[index])
    await p.keyboard.up(code)
    await settle(p)
    assert.deepEqual(await tables(p), poses[0])
  }
  // 在 A 持续按住时，D 在一帧之内按下又松开。双爪需出现一帧，然后回到单爪。
  await p.keyboard.down('a')
  await settle(p)
  const change = await p.evaluate(async () => {
    const table = document.getElementById('wood-white')
    const start = table.toDataURL()
    for (const type of ['keydown','keyup']) window.dispatchEvent(new KeyboardEvent(type, { code:'KeyD' }))
    const result = []
    for (let i = 0; i < 4; i++) {
      await new Promise(requestAnimationFrame)
      result.push(table.toDataURL() !== start)
    }
    return result
  })
  assert.equal(change.filter(Boolean).length, 1, '短按应该只显示一帧')
  await p.keyboard.up('a')
  await p.keyboard.press('Escape')
  for (const [width,height] of [[920,600],[1280,800],[768,1024],[390,844]]) {
    await p.setViewportSize({width,height})
    const fits = await p.evaluate(() => {
      const boxes = [...document.querySelectorAll('canvas')].map(c => c.getBoundingClientRect())
      return document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight &&
        boxes.every(b => b.width > 100 && Math.abs(b.width / b.height - 612 / 352) < 0.002)
    })
    assert.ok(fits, '六格布局溢出 ' + width)
    await p.click('#pet')
    const native = await p.evaluate(() => {
      const boxes = [...document.querySelectorAll('canvas')].map(c => c.getBoundingClientRect())
      return document.documentElement.scrollWidth <= innerWidth && boxes.every((box,i) =>
        box.width === 260 && boxes.slice(i+1).every(b => b.left >= box.right || b.right <= box.left ||
          b.top >= box.bottom || b.bottom <= box.top))
    })
    assert.ok(native, '桌宠尺寸重叠或横向溢出 ' + width)
    await p.click('#fit')
  }
}

try {
  for (const fallback of [false, true]) {
    const p0 = await open(original, fallback)
    const reference = await replay(p0, true)
    await p0.close()
    const p1 = await open(next, fallback)
    const actual = await replay(p1, false)
    for (const name of Object.keys(reference)) {
      assert.deepEqual(actual[name], reference[name], 'P0 对照不一致 ' + name)
    }
    await viewChecks(p1, reference)
    const gpu = await p1.evaluate(() => !!document.getElementById('pc-white').getContext('webgl'))
    assert.equal(gpu, !fallback)
    console.log((gpu ? 'WebGL' : 'Canvas 2D') + ' · P0 两种皮肤各 ' + Object.keys(reference).length +
      ' 帧完全一致，六格定格、轮廓、换肤、肩部、键鼠和布局通过')
    await p1.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
