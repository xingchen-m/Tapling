import { expect, it } from 'vitest'
import { prepareHits, thumbnailLimit } from './performance'

it('智能模式随设备调整缓存，帧延迟偏高时按需计算命中区域', () => {
  expect([2, 4, 8].map((cores) => thumbnailLimit('auto', cores))).toEqual([64, 128, 192])
  expect(prepareHits('auto', 2)).toBe(true)
  expect(prepareHits('auto', 4)).toBe(false)
})

it('手动档位不受设备或帧延迟的影响', () => {
  expect(thumbnailLimit('performance', 2)).toBe(240)
  expect(thumbnailLimit('balanced', 8)).toBe(128)
  expect(thumbnailLimit('eco', 16)).toBe(64)
  expect(prepareHits('performance', 8)).toBe(true)
  expect(prepareHits('balanced', 0)).toBe(false)
  expect(prepareHits('eco', 0)).toBe(false)
})
