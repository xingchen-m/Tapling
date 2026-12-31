import { expect, it } from 'vitest'
import { rightHand } from '../../../../prototypes/p0/arm'
import { caps } from '../../../engine/input/keys'
import { hitKey, keyFor, keys } from './keys'
import { mouseArm } from './mouse'

it('标准工位保留 P0 整个鼠标行程和手臂各采样点', () => {
  let maxError = 0
  for (let x = 0; x <= 10; x++) {
    for (let y = 0; y <= 10; y++) {
      const expected = rightHand(x / 10, y / 10)
      const actual = mouseArm(x / 10, y / 10)
      maxError = Math.max(maxError, Math.abs(actual.x - expected.mouseX), Math.abs(actual.y - expected.mouseY))
      expected.points.forEach(([px, py], i) => {
        maxError = Math.max(maxError, Math.abs(actual.points[2 * i] - px), Math.abs(actual.points[2 * i + 1] - py))
      })
    }
  }
  expect(maxError).toBeLessThan(1e-9)
})

it('15 个键的灯光、爪位和点击共用坐标，其他输入落在有效分区', () => {
  expect(keys).toHaveLength(15)
  for (const key of keys) {
    expect(keyFor(key.index)).toBe(key)
    expect(hitKey(key.x, key.y)).toBe(key.index)
  }
  caps.forEach((_, index) => expect(keys).toContain(keyFor(index)))
  expect(hitKey(10, 340)).toBeUndefined()
})
