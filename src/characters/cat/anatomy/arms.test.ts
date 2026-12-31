import { afterEach, expect, it, vi } from 'vitest'
import { facePose } from './arms/posed'
import { momentPose } from '../actions/moments'
import { nearestHand, keys } from '../standard/keys'
import { armAt } from '../standard/mouse'
import type { Point } from '../../../shared/types'

class RecordingPath {
  points: Point[] = []
  moveTo(x: number, y: number) { this.points.push({ x, y }) }
  lineTo(x: number, y: number) { this.points.push({ x, y }) }
  bezierCurveTo(...coords: number[]) {
    for (let i = 0; i < coords.length; i += 2) this.lineTo(coords[i], coords[i + 1])
  }
  closePath() {}
  arc() {}
}

afterEach(() => vi.unstubAllGlobals())

function shift(dx: number, dy: number) {
  return {
    a: 1, b: 0, c: 0, d: 1, e: dx, f: dy, isIdentity: !dx && !dy,
    transformPoint: (p: Point) => ({ x: p.x + dx, y: p.y + dy }),
  } as DOMMatrix
}

it.each(['wipe', 'yawn'] as const)('%s 使用相同的按键手型，只控制平移和旋转', kind => {
  const sample = (t: number) => facePose(momentPose(kind, t))
  expect(sample(0)).toEqual(sample(1))
  expect(sample(0.5).y).toBeLessThan(sample(0).y - 60)
  expect(Object.keys(sample(0.5)).sort()).toEqual(['turn', 'x', 'y'])
  if (kind === 'wipe') expect(sample(0.6).x).toBeGreaterThan(sample(0.4).x + 50)
})

it('从内侧琴键到最外一列均使用 P0 的完整按键手型', () => {
  for (const key of keys) expect(nearestHand(key.x, key.y)).toBe(key.hand)
  for (let x = 285; x < 570; x += 9)
    for (let y = 221; y < 350; y += 9)
      expect(keys.some(key => key.hand === nearestHand(x, y))).toBe(true)
})

it('身体移动时两端跟肩膀，掌心与鼠标保持原位置', () => {
  vi.stubGlobal('Path2D', RecordingPath)
  for (const fx of [0, 0.5, 1]) for (const fy of [0, 0.5, 1]) {
    const a = armAt(fx, fy)
    const b = armAt(fx, fy, shift(14, -9))
    expect([a.x,a.y]).toEqual([b.x,b.y])
    const old = (a.fill as unknown as RecordingPath).points
    const moved = (b.fill as unknown as RecordingPath).points
    for (const i of [0,25]) expect(moved[i]).toEqual({ x: old[i].x + 14, y: old[i].y - 9 })
    expect(moved.slice(9,17)).toEqual(old.slice(9,17))
  }
})
