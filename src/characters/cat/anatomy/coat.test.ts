import { expect, it, vi } from 'vitest'
import { catSkins } from '../skins'
import { tintTip } from '../standard/coat'
import { coatPaint, tintPaw } from './coat'

function brush() {
  const addColorStop = vi.fn()
  const createLinearGradient = vi.fn((_x0: number, _y0: number, _x1: number, _y1: number) => ({
    addColorStop,
  }))
  const ctx = {
    createLinearGradient,
    fill: vi.fn(),
  } as unknown as CanvasRenderingContext2D
  return { ctx, createLinearGradient, addColorStop }
}

it('左右肩随身体旋转、起伏和压缩时，同一位置采样相同的毛色', () => {
  const { ctx, createLinearGradient, addColorStop } = brush()
  const skin = { ...catSkins.classic }
  const body = coatPaint(ctx, skin)
  expect(coatPaint(ctx, skin)).toBe(body)
  expect(createLinearGradient.mock.calls).toEqual([[0, -0.52, 0, 0.42]])
  const torso = { a: 0.88, b: 0.66, c: -0.54, d: 0.72, e: -0.04, f: 0.07 } as DOMMatrix
  coatPaint(ctx, skin, torso)
  const [x0, y0, x1, y1] = createLinearGradient.mock.calls[1]
  const dx = x1 - x0
  const dy = y1 - y0
  for (const x of [-0.46, 0.46]) {
    for (const y of [-0.24, 0.12, 0.32]) {
      const px = torso.a * x + torso.c * y + torso.e
      const py = torso.b * x + torso.d * y + torso.f
      const t = ((px - x0) * dx + (py - y0) * dy) / (dx * dx + dy * dy)
      expect(t).toBeCloseTo((y + 0.52) / 0.94, 10)
    }
  }
  expect(addColorStop.mock.calls.slice(2)).toEqual(addColorStop.mock.calls.slice(0, 2))
})

it('纯色皮肤直接复用毛色，异色爪从透明过渡到皮肤指定的掌色', () => {
  const { ctx, createLinearGradient, addColorStop } = brush()
  const flat = { ...catSkins.classic, coatTop: undefined, coatBottom: undefined }
  expect(coatPaint(ctx, flat)).toBe(flat.coat)
  expect(createLinearGradient).not.toHaveBeenCalled()
  for (const skin of Object.values(catSkins)) {
    if (skin.paw === skin.coat) continue
    expect(skin.paw).toMatch(/^#[\da-f]{6}$/i)
    tintPaw(ctx, {} as Path2D, skin, 0, 0, 0, 1)
    expect(addColorStop.mock.calls.slice(-2)).toEqual([
      [0, skin.paw + '00'],
      [1, skin.paw],
    ])
  }
})

it('异色掌尖跟随掌心，向肩部渐隐，普通皮肤不添加第二层染色', () => {
  const { ctx, addColorStop } = brush()
  const createRadialGradient = vi.fn(() => ({ addColorStop }) as CanvasGradient)
  ctx.createRadialGradient = createRadialGradient
  ctx.fillRect = vi.fn()
  tintTip(ctx, undefined, 130, 240)
  expect(createRadialGradient).not.toHaveBeenCalled()
  expect(ctx.fillRect).not.toHaveBeenCalled()

  const { paw } = catSkins.siamese
  for (const [x, y] of [[130, 240], [418, 282]]) {
    tintTip(ctx, paw, x, y)
    expect(createRadialGradient).toHaveBeenLastCalledWith(x, y, 18, x, y, 40)
    expect(addColorStop.mock.calls.slice(-2)).toEqual([[0, paw], [1, paw + '00']])
    expect(ctx.fillRect).toHaveBeenLastCalledWith(x - 40, y - 40, 80, 80)
  }
})
