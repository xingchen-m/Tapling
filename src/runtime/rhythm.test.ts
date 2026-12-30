import { it, expect, vi } from 'vitest'
import { Rhythm, dayCount, tally } from './rhythm'

it('慢打无效果，快打出现火苗，持续快打触发星火，冷却中不重放', () => {
  const rhythm = new Rhythm()
  const paint = vi.fn()
  const c = new Proxy({} as CanvasRenderingContext2D, { get: () => paint })
  for (let i = 0; i < 10; i++) rhythm.tap(i * 300)
  rhythm.paint(c, 240, 240, 2800)
  expect(paint).not.toHaveBeenCalled()
  for (let i = 0; i < 8; i++) rhythm.tap(5000 + i * 100)
  rhythm.paint(c, 240, 240, 5800)
  expect(paint).toHaveBeenCalledWith('×8', 0, 32)
  paint.mockClear()
  for (let i = 8; i < 15; i++) rhythm.tap(5000 + i * 100)
  rhythm.paint(c, 240, 240, 6600)
  expect(paint).toHaveBeenCalledWith('×15', 0, 32)
  expect(paint).toHaveBeenCalledWith(1.26, 1.26)
  paint.mockClear()
  for (let i = 0; i < 10; i++) rhythm.tap(8000 + i * 90)
  rhythm.paint(c, 240, 240, 8900)
  expect(paint).not.toHaveBeenCalled()
})

it('快打表情和火苗同步，升级时不重置，结束后完全放松', () => {
  const r = new Rhythm()
  expect(r.effort(0)).toBe(0)
  for (let i = 0; i < 8; i++) r.tap(i * 80)
  expect(r.effort(650)).toBeGreaterThan(0)
  expect(r.effort(810)).toBeCloseTo(.78)
  for (let i = 8; i < 15; i++) r.tap(i * 80)
  expect(r.effort(1120)).toBe(1)
  expect(r.effort(2450)).toBeLessThan(.1)
  expect(r.effort(2500)).toBe(0)
})

it('敲击只累计当日次数', () => {
  const data = new Map()
  vi.stubGlobal('localStorage', { getItem: data.get.bind(data), setItem: data.set.bind(data) })
  try {
    tally()
    tally()
    expect(dayCount()).toBe(2)
    expect(dayCount(new Date(2000, 0, 1))).toBe(0)
    expect(data.size).toBe(1)
  } finally {
    vi.unstubAllGlobals()
  }
})
