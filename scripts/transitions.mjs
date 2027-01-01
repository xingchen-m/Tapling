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
          .replace('drawPuff(ctx', 'window.__puffPose = {move:beat.move, side:beat.side, roll:last.roll, contact:board.contact, pressed:board.pressed}; $&')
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
      body: '<!doctype html><style>*{margin:0}canvas{width:100vw;height:100vh}</style><body>',
    }),
  )
  await page.goto('http://tapling.test/')
  await page.evaluate(() => {
    window.__TAURI_INTERNALS__ = {
      metadata: { currentWindow: { label: 'main' } },
      invoke: async command => {
        if (command === 'drag') window.drags++
        return false
      },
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
    await checkPuffPointer(page)
    assert.deepEqual(errors, [])
  }
} finally {
  await browser.close()
}

// 只向无头页面发送指针事件。抱鱼是 CSS 镜像，键鼠桌则换边并保留键序。
async function checkPuffPointer(page) {
  const advance = ms => page.evaluate(ms => {
    window.__motionProbe.draw((window.__motionClock += ms))
    return window.__puffPose
  }, ms)
  for (const size of [0.5, 1, 2]) for (const flip of [false, true]) {
    await page.setViewportSize({ width: 260 * size, height: 220 * size })
    await page.evaluate(flip => {
      window.drags = 0
      localStorage['app.character'] = 'puff'
      localStorage['app.display'] = JSON.stringify({ flip })
      localStorage['puff.look'] = JSON.stringify({ stationMode: 'companion' })
      dispatchEvent(new StorageEvent('storage', { key: 'app.character' }))
      dispatchEvent(new Event('resize'))
    }, flip)
    const point = (x, y) => [
      Math.round(size * (130 + (flip ? -x : x) * 220 / 210)), Math.round(size * (110 + y * 220 / 210)),
    ]
    const tap = async (x, y) => {
      await page.mouse.click(...point(x, y))
      return advance(16)
    }
    for (const side of [-1, 1]) {
      const hand = await tap(side * 25, side < 0 ? 48 : 45)
      assert.equal(hand.move, 'highFive')
      assert.equal(hand.side, side)
      await advance(1200)
    }
    assert.equal((await tap(0, 55)).move, 'kick')
    assert.ok((await advance(1000)).roll > 0.98)
    await page.mouse.move(...point(-47, -9))
    await page.mouse.down()
    await page.mouse.move(...point(-20, -8), { steps: 3 })
    await page.mouse.up()
    assert.equal(await page.evaluate(() => window.drags), 1)
    assert.equal((await advance(200)).move, undefined, '拖动后不补播点击')
    await page.evaluate(() => {
      localStorage['puff.look'] = JSON.stringify({ stationMode: 'pointer' })
      dispatchEvent(new StorageEvent('storage', { key: 'puff.look' }))
    })
    await advance(300)
    assert.equal((await tap(flip ? 72 : -30, 46)).contact, 0, '换边后 Esc 仍在键盘左上角')
    await advance(300)
    assert.equal((await tap(-75, 75)).pressed, 1)
  }
  console.log('毛球 50%、100%、200% 正向及镜像击掌、抱鱼、拖动与键鼠命中通过')
}
