import { afterEach, expect, it, vi } from 'vitest'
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
  monitor(input)
  async function send(value: string) {
    const before = invoke.mock.calls.length
    localStorage.setItem('inputStatus', value)
    window.dispatchEvent(Object.assign(new Event('storage'), { key: 'inputStatus', newValue: value }))
    await vi.waitFor(() => expect(invoke).toHaveBeenCalledTimes(before + 1), { interval: 1 })
  }
  return {
    input, send,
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
