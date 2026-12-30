import { afterEach, expect, it, vi } from 'vitest'
import { Moments, momentPose } from './moments'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function burst(m: Moments, start: number) {
  for (let i = 0; i < 15; i++) m.key(start + 100 * i, false, false)
}

it('等待停手再擦汗，动作有起落，恢复打字时提前收爪', () => {
  const m = new Moments()
  burst(m, 0)
  expect(m.frame(1900, 0, false, false, true)).toBeUndefined()
  expect(m.frame(2100, 0, false, false, true)?.kind).toBe('wipe')
  expect(m.frame(2900, 0, false, false, true)?.reach).toBe(1)
  m.key(2900, false, false)
  expect(m.frame(3000, 0, false, false, true)?.reach).toBeLessThan(1)
  expect(m.frame(3100, 0, false, false, true)).toBeUndefined()
  for (const t of [0, 1]) expect(momentPose('wipe', t).reach).toBe(0)
  burst(m, 30000)
  expect(m.frame(32100, 0, false, false, true)).toBeUndefined()
  burst(m, 80000)
  expect(m.frame(82100, 0, false, false, true)?.kind).toBe('wipe')
})

it('慢速输入、忙碌和关闭速打均不会播放擦汗', () => {
  const m = new Moments()
  for (let i = 0; i < 16; i++) m.key(i * 300, false, false)
  expect(m.frame(5300, 0, false, false, true)).toBeUndefined()
  burst(m, 6000)
  expect(m.frame(8100, 0, false, true, true)).toBeUndefined()
  m.reset()
  for (let i = 0; i < 16; i++) m.key(i * 80, false, false, false)
  expect(m.frame(2000, 0, false, false, true)).toBeUndefined()
})

it('连续退格与复印机提示分开触发', () => {
  const m = new Moments()
  for (let i = 0; i < 6; i++) m.key(i * 150, true, false)
  expect(m.frame(1100, 0, false, false, true)?.kind).toBe('question')
  m.reset()
  m.key(40000, false, true)
  expect(m.frame(40400, 0, false, false, true)?.kind).toBe('printer')
})

it('同一天只挥爪一次，深夜空闲打哈欠，熟睡才做梦', () => {
  const data = new Map()
  vi.stubGlobal('localStorage', { getItem: data.get.bind(data), setItem: data.set.bind(data) })
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 30, 23, 30))
  expect(new Moments().frame(100, 1, false, false, false)?.kind).toBe('hello')
  const m = new Moments()
  expect(m.frame(100, 1, false, false, false)).toBeUndefined()
  expect(m.frame(30000, 30, false, false, false)?.kind).toBe('yawn')
  expect(m.frame(120000, 120, true, false, false)?.kind).toBe('dream')
})
