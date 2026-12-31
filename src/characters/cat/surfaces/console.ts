import type { Ctx } from '../standard/atlas'
import type { SurfaceState } from './types'
import { deck, housing, strike, width } from './deck'
import { box, oval } from './plane'

const centers = [126, width - 126]
const discY = 36, rx = 98, ry = 34
const neon = ['#ff78c8', '#5cf5ff']

function djBase(ctx: Ctx) {
  housing(ctx, '#272337')
  box(ctx, width / 2 - 31, 6, 62, 58, 7, '#3f3956')
  for (const [side, x] of centers.entries()) {
    oval(ctx, x, discY, rx, ry, '#9287ac')
    oval(ctx, x, discY, rx - 5, ry - 4, '#131225')
    oval(ctx, x, discY, rx - 23, ry - 10, '#221d39')
    ctx.lineWidth = 3
    ctx.strokeStyle = neon[side]
    ctx.stroke()
    const fader = width / 2 + (side ? 13 : -13)
    box(ctx, fader - 4, 13, 8, 44, 3, '#221d39')
    box(ctx, fader - 9, side ? 35 : 22, 18, 9, 2, neon[side])
  }
}

function discAt(x: number, y: number) {
  const side = x < width / 2 ? 0 : 1
  if (((x - centers[side]) / rx) ** 2 + ((y - discY) / ry) ** 2 <= 1) return side ? 10 : 3
}

export function turntables({ play, reduced }: SurfaceState) {
  const push = (side: number, pressure: number) => {
    const motion = reduced ? 0 : pressure
    return strike(centers[side] + (side ? -1 : 1) * (29 - motion * 18), discY - 5 + motion * 12)
  }
  const left = push(0, play.left.press)
  const right = push(1, play.right.press)
  return deck('dj', left, right, djBase, ctx => {
    for (let side = 0; side < 2; side++) {
      const pressure = side ? play.right.press : play.left.press
      const x = centers[side]
      oval(ctx, x, discY, 28, 10, pressure > 0.25 ? '#fff' : neon[side])
      if (pressure > 0.25) {
        ctx.lineWidth = 4
        ctx.strokeStyle = '#fff'
        ctx.beginPath()
        ctx.ellipse(x, discY, rx - 9, ry - 5, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
      // 桌面只投影快照的相位，惯性衰减由 brain.advanceTo 驱动。
      ctx.save()
      ctx.translate(x, discY)
      ctx.scale(1, ry / rx)
      if (!reduced) ctx.rotate(side ? -play.discAngle : play.discAngle)
      box(ctx, 46, -7, 36, 14, 5, '#efeaff')
      box(ctx, -84, -4, 15, 8, 3, neon[side])
      ctx.restore()
    }
  }, discAt)
}

const colors = ['#ff5e62', '#ffd147', '#4cd9b0']
const buttonY = 36
const positions = [1, 3, 5, 8, 10, 12].map((key, i) => ({
  key, x: centers[Number(i > 2)] + (i % 3 - 1) * 65, color: colors[i % 3],
}))

function arcadeBase(ctx: Ctx) {
  housing(ctx, '#35304d', '#4a4463')
  for (const { x } of positions) oval(ctx, x, buttonY + 5, 30, 23, '#171422')
  // 置中摇杆是面板装饰，两边各有独立的三枚按键。
  oval(ctx, width / 2, 46, 30, 14, '#171422')
  box(ctx, width / 2 - 6, 12, 12, 36, 5, '#afa9c6')
  oval(ctx, width / 2, 16, 18, 16, '#ec5267')
  oval(ctx, width / 2 - 6, 11, 6, 4, '#ffb2b8')
}

function arcadeAt(x: number, y: number) {
  for (const button of positions)
    if (((x - button.x) / 30) ** 2 + ((y - buttonY) / 24) ** 2 <= 1) return button.key
}

function buttonIndex(key: number) {
  const pos = key % 7
  return pos < 3 ? 0 : pos > 3 ? 2 : 1
}

export function arcade({ play }: SurfaceState) {
  const left = play.left.press >= 0.32 ? buttonIndex(play.leftKey >= 0 ? play.leftKey : 3) : -1
  const right = play.right.press >= 0.32 ? buttonIndex(play.rightKey >= 7 ? play.rightKey : 10) + 3 : -1
  return deck('arcade',
    left < 0 ? { kind: 'up' } : strike(positions[left].x, buttonY + 8),
    right < 0 ? { kind: 'up' } : strike(positions[right].x, buttonY + 8),
    arcadeBase, ctx => {
      for (let i = 0; i < positions.length; i++) {
        const { x, color } = positions[i]
        const active = i === left || i === right
        const y = active ? buttonY + 6 : buttonY - 1
        oval(ctx, x, y, 25, 18, active ? '#fff' : color)
        oval(ctx, x - 7, y - 5, 9, 5, active ? color : '#ffffff9c')
      }
    }, arcadeAt)
}
