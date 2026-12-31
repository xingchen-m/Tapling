import { expect, it } from 'vitest'
import type { MascotSnapshot } from '../brain'
import { defaultLook } from '../presets'
import type { RenderOptions } from '../renderer'
import type { Ctx, Rect } from './atlas'
import { frames } from './atlas.json'
import type { StandardPaint } from './coat'
import { portrait, type Clothes } from './portrait'

const pose = { leftEye: 1, rightEye: 1, lookX: 0, lookY: 0 }
const snap = { expression: 'normal', surprise: { kind: 'shades', weight: 1 } } as MascotSnapshot
const opts: RenderOptions = {
  blink: 1, time: 0, dark: false,
  outfit: { ...defaultLook, face: 'shades', effects: 'off', ink: 'classic' },
}

function draw(options: RenderOptions) {
  const layers: string[] = []
  const movement: number[] = []
  const ctx = {
    save() {}, restore() {}, scale() {},
    rotate(radians: number) { movement.push(radians) },
    translate(x: number, y: number) { if (x === 0 && y === 22) movement.push(y) },
    fillRect: () => layers.push('shades'),
  }
  const art = {
    paint(_ctx: Ctx, tile: Rect) {
      layers.push(tile === frames.body ? 'body' : 'expression')
    },
  } as StandardPaint
  const item = (name: string) => ({
    x: 0, y: 0, radius: 1, tilt: 0, depth: 1, swing: 0, flutter: 0, tailY: 0,
    draw: (_ctx: Ctx, _pose: unknown, layer: string) => layers.push(name + '-' + layer),
  })
  const clothes: Clothes = { hat: item('hat'), scarf: item('scarf'), cape: item('cape') }
  portrait(ctx as unknown as Ctx, art, pose, snap, options, clothes, false, 0)
  return { movement, layers: [...new Set(layers)] }
}

it('猫脸与镜片位于后摆和头盔玻璃、领口之间', () => {
  expect(draw(opts).layers).toEqual([
    'cape-back', 'hat-back', 'scarf-back', 'body', 'expression', 'shades',
    'hat-front', 'cape-front', 'scarf-front',
  ])
})

it('墨镜沿脸部纵轴下滑，拖拽和减少动态时回到眼窝', () => {
  const angle = Math.atan2(36, 117)
  expect(draw(opts).movement).toEqual([angle, 22])
  for (const flags of [{ dragActive: true }, { reducedMotion: true }]) {
    expect(draw({ ...opts, ...flags }).movement).toEqual([angle])
  }
})
