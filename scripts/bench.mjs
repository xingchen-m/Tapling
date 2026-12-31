// 无头 Chromium 的动画基准。仅在临时副本中接入采样点和模拟输入。
import { chromiumShell } from './headless.mjs'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { copyFileSync, cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

function bundle(dir) {
  cpSync('src', join(dir, 'src'), { recursive: true })
  cpSync('src-tauri/tauri.conf.json', join(dir, 'src-tauri/tauri.conf.json'))
  symlinkSync(resolve('node_modules'), join(dir, 'node_modules'), 'junction')
  copyFileSync('src/settings/tapling.css', join(dir, 'tapling.css'))
  writeFileSync(
    join(dir, 'index.html'),
    '<!doctype html><meta charset=utf-8><link rel=stylesheet href=tapling.css><body>',
  )
  const file = join(dir, 'src/runtime/deskRuntime.ts')
  const code = readFileSync(file, 'utf8')
  const entry = code.includes('function dispatchInput(') ? 'dispatchInput' : 'event => brain.onInput(event)'
  const probe = code
    .replaceAll('() => performance.now() / 1000', '$& + window.shiftClock')
    .replace(
      'hitTest = actor.render',
      `
      window.framesDrawn.push(now)
      if (window.pending) {
        window.latencies.push(performance.now() - window.pending)
        window.pending = 0
      }
      $&`,
    )
    .replace(
      'const stopInput =',
      `window.inspectPet = () => brain.snapshot()
      window.inject = ${entry}
      $&`,
    )
  for (const key of ['window.inject', 'window.framesDrawn', 'window.shiftClock'])
    if (!probe.includes(key)) throw Error('未找到基准采样点 ' + key)
  writeFileSync(file, probe)
  const out = join(dir, 'bench.js')
  execFileSync('bun', ['build', file, '--minify', '--outfile', out], {
    stdio: ['ignore', 'ignore', 'inherit'],
  })
  return readFileSync(out, 'utf8')
}

function connect(child) {
  const requests = new Map()
  let id = 0,
    buffer = ''
  child.stdio[4].setEncoding('utf8')
  child.stdio[4].on('data', (data) => {
    const messages = (buffer + data).split('\0')
    buffer = messages.pop()
    for (const raw of messages) {
      const message = JSON.parse(raw)
      const request = requests.get(message.id)
      if (!request) continue
      requests.delete(message.id)
      if (message.error) request.reject(Error(message.error.message))
      else request.resolve(message.result)
    }
  })
  const fail = (error) => {
    for (const request of requests.values()) request.reject(error)
    requests.clear()
  }
  child.once('error', fail)
  child.once('exit', () => fail(Error('Chromium 已退出')))
  child.stdio[3].on('error', fail)
  return (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      if (child.exitCode !== null || child.signalCode) return reject(Error('Chromium 异常退出'))
      requests.set(++id, { resolve, reject })
      child.stdio[3].write(JSON.stringify({ id, sessionId, method, params }) + '\0')
    })
}

// 此函数作为字符串送进测试页，保持合成负载独立于 Node 的计时器。
function play(scene) {
  clearInterval(window.keys)
  clearInterval(window.mouse)
  const desk = scene === 'computer' ? 'computer' : 'rgb'
  localStorage['cat.look'] = JSON.stringify({ skin: 'peach', desk })
  dispatchEvent(new StorageEvent('storage', { key: 'cat.look' }))
  let count = 0
  function emit(event) {
    if (!window.pending) window.pending = performance.now()
    window.inject(event)
  }
  if (scene === 'sleep') window.shiftClock += 100
  if (scene === 'sleep' || scene === 'idle') return
  window.keys = setInterval(() => {
    const zone = count++ % 2 ? 'leftMid' : 'rightMid'
    emit({ type: 'keyDown', zone })
    emit({ type: 'keyUp', zone })
  }, 70)
  if (scene === 'typing') return
  window.mouse = setInterval(() => {
    emit({ type: 'mouseMove', nx: Math.sin(performance.now() / 110), ny: 0.4 })
    if (count % 7 === 0) {
      emit({ type: 'mouseDown', button: 'left' })
      emit({ type: 'mouseUp', button: 'left' })
    }
  }, 16)
}

function p95(values) {
  if (!values.length) return null
  return +values.sort((a, b) => a - b)[Math.floor(values.length * 0.95)].toFixed(1)
}

async function measure(dir, script, send) {
  const { targetId } = await send('Target.createTarget', { url: pathToFileURL(join(dir, 'index.html')).href })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const call = (method, params) => send(method, params, sessionId)
  async function evaluate(expression) {
    const data = await call('Runtime.evaluate', { expression, returnByValue: true })
    if (data.exceptionDetails) throw Error(data.exceptionDetails.exception.description)
    return data.result.value
  }
  await call('Emulation.setDeviceMetricsOverride', {
    width: 260,
    height: 220,
    deviceScaleFactor: 2,
    mobile: false,
  })
  await call('Performance.enable', { timeDomain: 'threadTicks' })
  const cpu = async () =>
    (await call('Performance.getMetrics')).metrics.find((m) => m.name === 'ThreadTime').value
  await wait(260)
  await evaluate(
    'window.framesDrawn=[];window.latencies=[];window.pending=window.shiftClock=0;Math.random=()=>0.51;' +
      script +
      ';void 0',
  )
  const scenes = ['idle', 'typing', 'mixed', 'sleep']
  if (script.includes('computer')) scenes.push('computer')
  const result = {}
  for (const scene of scenes) {
    await evaluate(`(${play})(${JSON.stringify(scene)})`)
    await wait(660)
    await evaluate('window.framesDrawn=[];window.latencies=[];window.pending=0;void 0')
    const start = await cpu()
    const time = Date.now()
    await wait(3000)
    const end = await cpu()
    const seconds = (Date.now() - time) / 1000
    const [frames, latencies] = await evaluate('[window.framesDrawn, window.latencies]')
    if (frames.length < 2 || (!['idle', 'sleep'].includes(scene) && !latencies.length))
      throw Error('没有收到预期的绘制或输入事件 ' + scene)
    await call('HeapProfiler.collectGarbage')
    const { usedSize } = await call('Runtime.getHeapUsage')
    result[scene] = {
      fps: +(frames.length / seconds).toFixed(1),
      frameP95ms: p95(frames.slice(1).map((t, i) => t - frames[i])),
      threadMsPerSec: +(((end - start) * 1000) / seconds).toFixed(2),
      inputP95ms: p95(latencies),
      heapMiB: +(usedSize / 1048576).toFixed(2),
    }
  }
  // 测完再切换系统偏好。即使 change 尚未派送，第一下也不能生成浮字或波纹。
  if (scenes.includes('computer')) {
    await evaluate('clearInterval(window.keys); clearInterval(window.mouse)')
    await call('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    })
    const quiet = await evaluate(`
      window.inject({ type: 'keyDown', zone: 'leftMid' })
      const board = window.inspectPet().computer
      board.lit.length > 0 && board.stamps.length === 0 && board.flashAge === Infinity
    `)
    if (!quiet) throw Error('减少动态效果时仍在发射特效，或物理按压丢失')
  }
  return result
}

const dir = mkdtempSync(join(tmpdir(), 'tapling-perf-'))
let child
try {
  const script = bundle(dir)
  child = spawn(
    chromiumShell(),
    ['--headless', '--remote-debugging-pipe', '--no-first-run', '--user-data-dir=' + join(dir, 'profile')],
    { stdio: ['ignore', 'ignore', 'inherit', 'pipe', 'pipe'] },
  )
  const timeout = setTimeout(() => child.kill(), 60000)
  timeout.unref()
  console.log(JSON.stringify(await measure(dir, script, connect(child)), null, 2))
} finally {
  if (child?.pid && child.exitCode === null && !child.signalCode) {
    const closed = once(child, 'close')
    child.kill()
    await closed
  }
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 })
}
