// 在隔离的无头 Chromium 页面回放桌宠真实渲染路径，按可控时钟推进。
// 采样点只注入内存中的测试包，不修改源文件或启用系统监听。
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { chromiumShell } from './headless.mjs'
import { chromium } from 'playwright'

const code = execFileSync(
  'bun',
  [
    '-e',
    `
  const result = await Bun.build({
    entrypoints: ['src/runtime/deskRuntime.ts'], minify: true, target: 'browser',
    plugins: [{name:'motion', setup(build) {
      build.onLoad({filter: /(?:deskRuntime|renderer|session)[.]ts$/}, async ({path}) => {
        const source = await Bun.file(path).text()
        return {loader:'ts',contents:source
          .replace('const vfx = new MascotVfx()', 'window.__catProbe = {brain, hit:(x,y)=>hitTest(x,y)}; $&')
          .replace('session.configure(next)', '$&; window.__motionProbe = {...window.__catProbe, dispatchInput, draw}')
          .replace('const clothes = wear(', 'window.__motionPosture = {y:pose.y, eye:pose.leftEye, reach:moment?.reach ?? 0, lit:snap.computer?.lit.length}; const clothes = wear(')}
      })
    }}],
  })
  if (!result.success) throw Error(String(result.logs))
  process.stdout.write(await result.outputs[0].text())
`,
  ],
  { encoding: 'utf8', maxBuffer: 5000000 },
)

const browser = await chromium.launch({ headless: true, executablePath: chromiumShell() })
try {
  const page = await browser.newPage({ viewport: { width: 260, height: 220 }, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/standard.png', (route) => route.fulfill({ path: 'public/standard.png' }))
  await page.route('**/*', (route) =>
    route.request().resourceType() === 'image' ? route.fallback() : route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><style>*{margin:0}canvas{width:260px;height:220px}</style><body>',
    }),
  )
  await page.goto('http://tapling.test/')
  await page.evaluate(() => {
    window.__TAURI_INTERNALS__ = {
      metadata: { currentWindow: { label: 'main' } },
      invoke: async () => false,
      transformCallback: () => 1,
      unregisterCallback: () => {},
    }
    localStorage['cat.look'] = JSON.stringify({ desk: 'computer', skin: 'peach' })
    localStorage['app.greeted'] = new Date().toDateString()
    window.__motionClock = 100
    performance.now = () => window.__motionClock
    window.requestAnimationFrame = () => 1
  })
  await page.addScriptTag({ content: code })
  await page.waitForFunction(() => window.__motionProbe, undefined, { polling: 20, timeout: 4000 })
  const result = await page.evaluate(() => {
    const { brain, dispatchInput, draw } = window.__motionProbe
    function tick(frames) {
      for (let i = 0; i < frames; i++) draw((window.__motionClock += 16))
      return window.__motionPosture
    }
    const down = () => dispatchInput({ type: 'keyDown', zone: 'rightMid' })
    const up = () => dispatchInput({ type: 'keyUp', zone: 'rightMid' })
    brain.preview('peekaboo')
    const start = tick(43)
    down()
    const first = tick(1)
    const settled = tick(14)
    up()
    tick(160)
    for (let i = 0; i < 15; i++) {
      down()
      up()
      tick(5)
    }
    const wipe = tick(84)
    down()
    const interrupted = tick(1)
    up()
    draw((window.__motionClock += 118000))
    const sleeping = tick(15)
    down()
    const waking = tick(1)
    const awake = tick(14)
    up()
    tick(25)
    return {
      from: start.y,
      firstFrameJump: Math.abs(first.y - start.y),
      keyLit: first.lit,
      settled: settled.y,
      wipe: wipe.reach,
      reachAfterKey: interrupted.reach,
      secondKeyLit: interrupted.lit,
      eyes: [sleeping.eye, waking.eye, awake.eye],
      wakeKeyLit: waking.lit,
    }
  })
  // 每次重新命中正在移动的爪子和额头。走 pointerdown、捕获和松手全程。
  const advance = ms => page.evaluate(ms => {
    const { brain, draw } = window.__motionProbe
    draw((window.__motionClock += ms))
    const { cat, touch } = brain.snapshot()
    return { lift: cat.right, cuddle: touch?.cuddle ?? 0 }
  }, ms)
  async function tap(part) {
    const [x, y] = await page.evaluate(part => {
      const { hit } = window.__motionProbe
      for (let x = innerWidth / 2; x < innerWidth; x++)
        for (let y = 0; y < innerHeight; y++)
          if (hit(x, y).part === part && hit(x + 2, y + 2).part === part) return [x, y]
      throw Error('找不到可点击的部位 ' + part)
    }, part)
    await page.mouse.move(x, y)
    await page.mouse.down()
    await advance(35)
    await page.mouse.up()
    return advance(65)
  }
  for (let i = 0; i < 6; i++) result.highFive = (await tap('paw')).lift
  await advance(400)
  for (let i = 0; i < 4; i++) await tap('forehead')
  result.cuddle = (await advance(300)).cuddle
  if (!process.argv.includes('--measure-only')) {
    // 保留默认隐私模式，直接点真实画布上的 Esc。索引 0 也必须走精确键帽分支。
    await page.evaluate(() => {
      localStorage['cat.look'] = JSON.stringify({ desk: 'rose', skin: 'peach' })
      dispatchEvent(new StorageEvent('storage', { key: 'cat.look' }))
    })
    await advance(1500)
    const [x, y] = await page.evaluate(() => {
      const { hit } = window.__motionProbe
      for (let y = innerHeight - 1; y >= 0; y--)
        for (let x = innerWidth - 1; x > innerWidth / 2; x--)
          if (hit(x, y).device === 0 && hit(x - 2, y - 2).device === 0) return [x - 1, y - 1]
      throw Error('桃桃电脑桌找不到 Esc 键帽')
    })
    await page.mouse.click(x, y)
    await advance(112)
    result.esc = await page.evaluate(() => window.__motionProbe.brain.snapshot().computer?.reach?.progress)
    assert.equal(result.esc, 1, '点击 Esc 后爪子应落到键心')
    await advance(210)
    assert.ok(await page.evaluate(() => !window.__motionProbe.brain.snapshot().computer?.reach), '点击后应收爪')
  }
  console.log(JSON.stringify(result))
  assert.deepEqual(errors, [])
  assert.ok(result.from > 0.6 && result.wipe > 0.9, '未到达躲藏或擦汗姿势')
  assert.ok(result.keyLit && result.secondKeyLit, '输入首帧必须点亮键帽')
  if (!process.argv.includes('--measure-only')) {
    assert.ok(result.firstFrameJump < 0.1 && Math.abs(result.settled) < 0.1, '躲藏被打断时应平滑起身')
    assert.equal(result.reachAfterKey, 0, '打字后仍在擦汗')
    const [sleeping, waking, awake] = result.eyes
    assert.ok(result.wakeKeyLit && sleeping === 0 && waking > 0 && waking < 0.1 && awake > 0.8,
      '睡醒时首帧亮键，随后逐渐睁眼')
    assert.ok(result.highFive > 0.8 && result.cuddle > 0.25, '连续点按不应重置击掌和抚摸进度')
  }
} finally {
  await browser.close()
}
