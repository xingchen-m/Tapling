import { actor } from '../characters/registry'
import type { Look } from '../characters/cat/presets'

// 缩略图只绘制一次，使用与桌宠相同的挂点与遮挡关系。
const still = new actor.Brain().update(0)
const effects = new actor.Effects()
export function thumbnail(look: Look) {
  const canvas = document.createElement('canvas')
  canvas.width = 300
  canvas.height = 226
  const ctx = canvas.getContext('2d')!
  ctx.scale(2, 2)
  ctx.translate(0, -9)
  actor.render(ctx, 150, 113, still, effects, {
    dark: false,
    time: 0,
    blink: 1,
    reducedMotion: true,
    outfit: { ...look, effects: 'off', ink: 'classic' },
  })
  return canvas
}
