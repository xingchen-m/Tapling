import { expect, it } from 'vitest'
import { FrameClock } from './frameLoop'

it.each([60, 120, 144])('在 %i Hz 下保留时间余量，不因时间戳取整丢帧', (hz) => {
  for (const fps of [8, 30, 60]) {
    const clock = new FrameClock()
    let count = 0
    for (let i = 0; i < hz * 10; i++) {
      if (clock.due(Math.round((i * 1000) / hz), 1000 / fps)) count++
    }
    expect(count).toBe(fps * 10)
  }
})

it('互动立即提帧，长时间暂停后不补绘积压帧', () => {
  const clock = new FrameClock()
  expect(clock.due(0, 1000 / 30)).toBe(true)
  expect(clock.due(16, 1000 / 60)).toBe(true)
  expect(clock.due(5000, 1000 / 60)).toBe(true)
  expect(clock.due(5008, 1000 / 60)).toBe(false)
})

it('低帧率定时器预留一帧，睡眠时的首个输入立即切换 60 帧', () => {
  const clock = new FrameClock()
  expect(clock.due(0, 125)).toBe(true)
  expect(clock.wait(8)).toBe(100)
  expect(clock.due(16, 1000 / 60)).toBe(true)
  expect(clock.wait(17)).toBe(0)
})
