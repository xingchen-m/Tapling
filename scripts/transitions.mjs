// 在隔离的无头 Chromium 页面回放桌宠真实渲染路径，固定每帧间隔 16ms。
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
      build.onLoad({filter: /(?:deskRuntime|renderer)[.]ts$/}, async ({path}) => {
        const source = await Bun.file(path).text()
        return {loader:'ts',contents:source
          .replace('const stopInput =', 'window.__motionProbe = {brain, dispatchInput, draw}; const stopInput =')
          .replace('const squash = snap.squash', 'window.__motionPosture = {y:pose.y, tilt:pose.tilt, reach:moment?.reach ?? 0, lit:snap.computer?.lit.length}; const squash = snap.squash')}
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
  await page.route('**/*', (route) =>
    route.fulfill({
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
    return {
      from: start.y,
      firstFrameJump: Math.abs(first.y - start.y),
      keyLit: first.lit,
      settled: settled.y,
      wipe: wipe.reach,
      reachAfterKey: interrupted.reach,
      secondKeyLit: interrupted.lit,
    }
  })
  console.log(JSON.stringify(result))
  assert.deepEqual(errors, [])
  assert.ok(result.from > 0.6 && result.wipe > 0.9, '未到达躲藏或擦汗姿势')
  assert.ok(result.keyLit && result.secondKeyLit, '输入首帧必须点亮键帽')
  if (!process.argv.includes('--measure-only')) {
    assert.ok(result.firstFrameJump < 0.1 && Math.abs(result.settled) < 0.1, '躲藏被打断时应平滑起身')
    assert.equal(result.reachAfterKey, 0, '打字后仍在擦汗')
  }
} finally {
  await browser.close()
}
