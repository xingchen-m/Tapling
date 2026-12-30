import { expect, it, vi } from 'vitest'
import { catSkins } from '../skins'
import { coatPaint, fillLimb, limbCoat, tintPaw } from './coat'

function brush() {
  const addColorStop = vi.fn()
  const createLinearGradient = vi.fn((_x0: number, _y0: number, _x1: number, _y1: number) => ({
    addColorStop,
  }))
  const ctx = {
    createLinearGradient,
    fill: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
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

it('幽灵肩根只保留一层透明度，并排除键鼠接触面', () => {
  class Shape {
    rect() {}
    addPath = vi.fn()
  }
  vi.stubGlobal('Path2D', Shape)
  try {
    const { ctx } = brush()
    const surface = new Path2D()
    const torso = { c: 0, d: 1, e: 0, f: 0 } as DOMMatrix
    const skin = catSkins.ghost
    const coat = limbCoat(ctx, skin, torso, surface)
    expect((coat.air as Path2D).addPath).toHaveBeenCalledWith(surface)
    ctx.clip = vi.fn()
    ctx.globalAlpha = 1
    let opacity = skin.alpha
    ctx.fill = () => {
      const a = ctx.globalAlpha
      opacity = ctx.globalCompositeOperation === 'destination-out' ? opacity * (1 - a) : a + opacity * (1 - a)
    }
    fillLimb(ctx, new Path2D(), coat)
    expect(ctx.clip).toHaveBeenCalledWith(coat.air, 'evenodd')
    expect(opacity).toBeCloseTo(skin.alpha)
  } finally {
    vi.unstubAllGlobals()
  }
})
