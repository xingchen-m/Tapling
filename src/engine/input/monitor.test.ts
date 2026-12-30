import { afterEach, expect, it, vi } from 'vitest'
import { capIndex } from './keys'
import { monitor } from './monitor'
import { restoreDefaults } from '../../storage/preferences'

const invoke = vi.hoisted(() => vi.fn())
vi.mock('@tauri-apps/api/core', () => ({ invoke, Channel: class {} }))

function setup(initial: Record<string, string> = {}) {
  const storage = new Map(Object.entries(initial))
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  })
  vi.stubGlobal('window', new EventTarget())
  const input = vi.fn()
  const controller = monitor(input)
  async function send(value: string) {
    const before = invoke.mock.calls.length
    localStorage.setItem('inputStatus', value)
    window.dispatchEvent(Object.assign(new Event('storage'), { key: 'inputStatus', newValue: value }))
    await vi.waitFor(() => expect(invoke).toHaveBeenCalledTimes(before + 1), { interval: 1 })
  }
  return {
    input,
    send,
    controller,
    status: () => storage.get('inputStatus'),
    last: () => invoke.mock.calls.at(-1)![1],
  }
}
afterEach(() => {
  vi.unstubAllGlobals()
  invoke.mockReset()
})

it('首次启动不发起权限请求或监听', () => {
  const app = setup()
  expect(app.status()).toBe('disabled')
  expect(invoke).not.toHaveBeenCalled()
})

it('只在主动开启时申请权限，拒绝后不把退出误报为进程异常', async () => {
  const app = setup()
  await app.send('enable')
  const { events, request } = app.last()
  expect(request).toBe(true)
  events.onmessage({ type: 'keyDown' })
  expect(app.input).not.toHaveBeenCalled()
  events.onmessage({ permission: 'denied' })
  events.onmessage({ permission: 'stopped' })
  expect(app.status()).toBe('denied')
  expect(localStorage.getItem('input')).toBe('0')
  await app.send('resume')
  expect(app.last()).toMatchObject({ request: false, enabled: true })
})

it('记住开启状态，下一次启动静默恢复，权限撤销后停止并释放按键', async () => {
  const app = setup({ input: '1' })
  await Promise.resolve()
  expect(app.last()).toMatchObject({ enabled: true, request: false })
  const { events } = app.last()
  events.onmessage({ permission: 'granted' })
  events.onmessage({ type: 'keyDown', zone: 'leftMid' })
  expect(app.input).toHaveBeenCalledWith({ type: 'keyDown', zone: 'leftMid' })
  expect(app.status()).toBe('enabled')
  await app.send('revoke')
  expect(app.last().enabled).toBe(false)
  expect(app.status()).toBe('denied')
  expect(app.input).toHaveBeenCalledWith({ type: 'keyUp' })
  expect(localStorage.getItem('input')).toBe('0')
})

it('恢复默认取消待授权的请求，忽略过期授权和旧事件', async () => {
  const app = setup()
  await app.send('enable')
  const { events } = app.last()
  restoreDefaults()
  expect(app.status()).toBe('disable')
  await app.send('disable')
  expect(app.last().enabled).toBe(false)
  app.input.mockClear()
  events.onmessage({ permission: 'granted' })
  events.onmessage({ type: 'keyDown' })
  expect(app.status()).toBe('disabled')
  expect(app.input).not.toHaveBeenCalled()
})

it('辅助程序异常退出时显示可重试的错误', async () => {
  const app = setup()
  await app.send('enable')
  app.last().events.onmessage({ permission: 'granted' })
  app.last().events.onmessage({ permission: 'stopped' })
  expect(app.status()).toBe('failed')
  expect(localStorage.getItem('input')).toBe('0')
})

it('首次调用失败后仍然可以重新开启', async () => {
  invoke.mockRejectedValueOnce(new Error('helper unavailable'))
  const app = setup()
  await app.send('enable')
  expect(app.status()).toBe('failed')
  await app.send('enable')
  app.last().events.onmessage({ permission: 'granted' })
  expect(app.status()).toBe('enabled')
})

it.each([true, false])('字母数字模式 %s 控制键帽显示', async (letters) => {
  const app = setup({ input: '1', 'app.controls': JSON.stringify({ game: true, letters }) })
  await Promise.resolve()
  const { events } = app.last()
  events.onmessage({ permission: 'granted' })
  for (const gameKey of ['KeyF', 'KeyZ', 'Digit1', 'Digit0']) {
    const key = { type: 'keyDown', zone: 'leftTop' }
    events.onmessage({ ...key, gameKey })
    expect(app.input).toHaveBeenLastCalledWith(letters ? { ...key, capX: capIndex(gameKey) } : key)
  }
})

it.each([true, false])('全局游戏键显示 %s 时只接收允许的方向与操作键', async (game) => {
  const app = setup({ input: '1', 'app.controls': JSON.stringify({ game, movement: false }) })
  await Promise.resolve()
  const { events } = app.last()
  expect(app.last()).toMatchObject({ game, movement: false, request: false })
  events.onmessage({ permission: 'granted' })
  events.onmessage({ type: 'keyDown', zone: 'leftMid', capX: 7, gameKey: 'KeyF' })
  expect(app.input).toHaveBeenLastCalledWith({ type: 'keyDown', zone: 'leftMid' })
  for (const gameKey of [
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
    'Space',
  ]) {
    const key = { type: 'keyDown', zone: 'leftMid' }
    events.onmessage({ ...key, gameKey })
    expect(app.input).toHaveBeenLastCalledWith(game ? { ...key, capX: capIndex(gameKey) } : key)
  }
})

it('勿扰暂停进程，恢复后不再申请授权，旧通道失效', async () => {
  const app = setup({ input: '1' })
  await Promise.resolve()
  const previous = app.last().events
  previous.onmessage({ permission: 'granted' })
  app.controller.pause(true)
  await vi.waitFor(() => expect(app.status()).toBe('paused'), { interval: 1 })
  expect(app.last().enabled).toBe(false)
  expect(localStorage.getItem('input')).toBe('1')
  previous.onmessage({ type: 'keyDown', zone: 'leftTop' })
  expect(app.input).not.toHaveBeenCalled()
  app.controller.pause(false)
  await vi.waitFor(() => expect(app.last()).toMatchObject({ enabled: true, request: false }), { interval: 1 })
  app.last().events.onmessage({ permission: 'granted' })
  expect(app.status()).toBe('enabled')
})

it('关闭发送鼠标位移时更换通道，改变特效不重启监听', async () => {
  const app = setup({ input: '1' })
  await Promise.resolve()
  app.last().events.onmessage({ permission: 'granted' })
  function change(settings: object) {
    localStorage.setItem('app.controls', JSON.stringify(settings))
    window.dispatchEvent(Object.assign(new Event('storage'), { key: 'app.controls' }))
  }
  change({ bubbles: false })
  expect(app.status()).toBe('enabled')
  change({ movement: false })
  await vi.waitFor(() => expect(app.last()).toMatchObject({ movement: false, request: false }), {
    interval: 1,
  })
  expect(invoke).toHaveBeenCalledTimes(2)
  expect(app.input).toHaveBeenCalledWith({ type: 'keyUp' })
})

it('关掉两种设备后停止辅助程序，只恢复已开启的设备', async () => {
  const app = setup({ input: '1', 'app.controls': '{"keyboard":false,"mouse":false}' })
  await vi.waitFor(() => expect(app.status()).toBe('inactive'), { interval: 1 })
  expect(app.last().enabled).toBe(false)
  localStorage.setItem('app.controls', '{"keyboard":false,"mouse":true,"scroll":false}')
  window.dispatchEvent(Object.assign(new Event('storage'), { key: 'app.controls' }))
  await vi.waitFor(
    () =>
      expect(app.last()).toMatchObject({
        enabled: true,
        request: false,
        keyboard: false,
        mouse: true,
        scroll: false,
        game: false,
      }),
    { interval: 1 },
  )
})
