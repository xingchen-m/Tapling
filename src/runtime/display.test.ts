import { afterEach, expect, it, vi } from 'vitest'
import { display, displayDefaults, displayKey, setDisplay } from '../storage/display'
import { mountDisplay } from './display'

const invoke = vi.hoisted(() => vi.fn())
vi.mock('@tauri-apps/api/core', () => ({ invoke, Channel: class {}, isTauri: () => true }))

function setup(initial: object = {}) {
  invoke.mockResolvedValue(undefined)
  const storage = new Map([[displayKey, JSON.stringify(initial)]])
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  })
  vi.stubGlobal('window', Object.assign(new EventTarget(), { setInterval, setTimeout }))
  const canvas = { style: {} } as HTMLCanvasElement
  const pause = vi.fn()
  const mount = () => mountDisplay(canvas, pause, vi.fn())!
  const command = (value: string) => invoke.mock.calls.findLast(([cmd]) => cmd === 'connect_display')![1].events.onmessage(value)
  const change = (patch: Parameters<typeof setDisplay>[0]) => {
    setDisplay(patch)
    window.dispatchEvent(Object.assign(new Event('storage'), { key: displayKey }))
  }
  return { canvas, pause, mount, command, change }
}
afterEach(() => {
  vi.unstubAllGlobals()
  invoke.mockReset()
})

it.each([50, 100, 200])('从 %i%% 归位要等目标尺寸生效，随后保存最终坐标', async size => {
  let resized!: () => void
  const app = setup({ size })
  let wait = false
  invoke.mockImplementation(async (cmd, args) => {
    if (cmd === 'configure_display' && wait && args.size === 100)
      await new Promise<void>(resolve => { resized = resolve })
    if (cmd === 'settle') return args.reset ? [640, 380] : [100, 100]
  })
  const dispose = app.mount()
  await vi.waitFor(() => expect(localStorage.getItem('app.location')).toBe('100,100'), { interval: 1 })
  wait = true
  app.change(displayDefaults)
  app.command('reset')
  if (size !== 100) {
    await vi.waitFor(() => expect(resized).toBeDefined(), { interval: 1 })
    expect(invoke).not.toHaveBeenCalledWith('settle', expect.objectContaining({ reset: true }))
    resized()
  }
  await vi.waitFor(() => expect(localStorage.getItem('app.location')).toBe('640,380'), { interval: 1 })
  expect(invoke).toHaveBeenCalledWith('settle', { xy: null, snap: true, reset: true })
  dispose()
})

it('设置页、托盘和重启后都从勿扰恢复到最近一次可见模式', () => {
  const app = setup({ mode: 'work', fade: false })
  const dispose = app.mount()
  app.change({ mode: 'hidden' })
  expect(app.pause).toHaveBeenLastCalledWith(true)
  dispose()
  const close = app.mount()
  app.command('pause')
  expect(display().mode).toBe('work')
  expect(app.pause).toHaveBeenLastCalledWith(false)
  app.command('interactive')
  app.command('pause')
  app.change({ size: 125 })
  app.command('pause')
  expect(display()).toMatchObject({ mode: 'interactive', size: 125 })
  close()
})

it('透明度和镜像不重设原生窗口，置顶、吸附、大小各自只应用变动', async () => {
  const app = setup()
  const dispose = app.mount()
  await vi.waitFor(() => expect(invoke).toHaveBeenCalledTimes(3), { interval: 1 })
  invoke.mockClear()
  app.change({ opacity: 75 })
  app.change({ flip: true })
  app.change({ top: false })
  app.change({ snap: false })
  app.change({ size: 150 })
  await vi.waitFor(() => expect(invoke).toHaveBeenCalledTimes(4), { interval: 1 })
  expect(invoke.mock.calls).toEqual([
    ['configure_display', { mode: null, top: false, size: null }],
    ['settle', { xy: null, snap: false, reset: false }],
    ['configure_display', { mode: null, top: null, size: 150 }],
    ['settle', { xy: null, snap: false, reset: false }],
  ])
  expect(app.canvas.style.opacity).toBe('0.75')
  expect(app.pause).toHaveBeenCalledOnce()
  dispose()
})

it('工作模式改变不透明度时保留淡出距离，不重启计时器，关闭后忽略迟到的距离', async () => {
  vi.useFakeTimers()
  const app = setup({ mode: 'work' })
  const timer = vi.spyOn(window, 'setInterval')
  let complete!: (distance: number) => void
  invoke.mockImplementation((cmd: string) => {
    if (cmd === 'cursor_distance') return new Promise<number>(resolve => { complete = resolve })
  })
  const dispose = app.mount()
  try {
    await vi.advanceTimersByTimeAsync(85)
    complete(0)
    await vi.advanceTimersByTimeAsync(0)
    expect(app.canvas.style.opacity).toBe('0.2')
    app.change({ opacity: 50 })
    expect(app.canvas.style.opacity).toBe('0.1')
    expect(timer).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(85)
    app.change({ fade: false })
    complete(0)
    await vi.advanceTimersByTimeAsync(100)
    expect(app.canvas.style.opacity).toBe('0.5')
    expect(vi.getTimerCount()).toBe(0)
  } finally {
    dispose()
    timer.mockRestore()
    vi.useRealTimers()
  }
})

it('缩放成功后定位失败，再切回原尺寸仍会重设窗口', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const app = setup()
  const dispose = app.mount()
  try {
    await vi.waitFor(() => expect(invoke).toHaveBeenCalledTimes(3), { interval: 1 })
    invoke.mockResolvedValueOnce(undefined).mockRejectedValueOnce(Error('monitor unavailable'))
    app.change({ size: 200 })
    await vi.waitFor(() => expect(error).toHaveBeenCalledOnce(), { interval: 1 })
    invoke.mockClear()
    app.change({ size: 100 })
    await vi.waitFor(() => expect(invoke).toHaveBeenCalledWith('configure_display',
      expect.objectContaining({ size: 100 })), { interval: 1 })
  } finally {
    dispose()
    error.mockRestore()
  }
})

it('重启只恢复保存的快捷键，设置页关闭它时主窗口不会再次注销', () => {
  const app = setup()
  localStorage.setItem('app.hideKey', 'Ctrl+Alt+H')
  const dispose = app.mount()
  localStorage.removeItem('app.hideKey')
  window.dispatchEvent(Object.assign(new Event('storage'), { key: 'app.hideKey', newValue: null }))
  expect(invoke.mock.calls.filter(([name]) => name === 'set_hide_key')).toEqual([
    ['set_hide_key', { key: 'Ctrl+Alt+H' }],
  ])
  dispose()
})

it('置顶例外保存后重启仍生效，清空名单会通知原生窗口', async () => {
  const app = setup({ exceptions: [null, 'bad', 'Game.exe'] })
  expect(display().top).toBe(true)
  expect(display().exceptions).toEqual(['Game.exe'])
  app.change({ opacity: 70 })
  const dispose = app.mount()
  await vi.waitFor(() => expect(invoke).toHaveBeenCalledWith('configure_display',
    expect.objectContaining({ top: true, exceptions: ['Game.exe'] })))
  app.change({ exceptions: [] })
  await vi.waitFor(() => expect(invoke).toHaveBeenCalledWith('configure_display',
    expect.objectContaining({ top: null, exceptions: [] })))
  dispose()
})
