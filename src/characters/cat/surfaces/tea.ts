import type { Ctx } from '../standard/atlas'
import type { SurfaceState } from './types'
import { deck, housing, strike, width } from './deck'
import { box, oval } from './plane'

function teaBase(ctx: Ctx) {
  const wood = ctx.createLinearGradient(0, 0, 0, 71)
  wood.addColorStop(0, '#8f2e2b')
  wood.addColorStop(1, '#b8463a')
  housing(ctx, wood, '#521a1e', '#391617')
  ctx.strokeStyle = '#f2c65e'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(11, 9, width - 22, 52, 7)
  ctx.stroke()
  oval(ctx, width / 2, 41, 30, 13, '#1c6e59')
  oval(ctx, width / 2, 33, 21, 13, '#d9f2e6')
  oval(ctx, width / 2, 30, 16, 6, '#7cd1a8')
}

function ornaments(ctx: Ctx, left: number, right: number) {
  for (let i = 0; i < 2; i++) {
    const x = 28 + i * 31, y = 18 + left * (i ? 2 : 5)
    box(ctx, x, y + 6, 26, 30, 4, '#237a5a')
    box(ctx, x, y, 26, 30, 4, '#fff9ed')
    ctx.strokeStyle = '#5c4b3a'
    ctx.lineWidth = 3
    ctx.stroke()
    oval(ctx, x + 13, y + 15, 6, 8, i ? '#1b8559' : '#d92b2b')
  }
  ctx.save()
  ctx.translate(473, 37 - right * 7)
  ctx.rotate(right * 0.19)
  ctx.fillStyle = '#ffd652'
  ctx.strokeStyle = '#7d4a14'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(-28, -6)
  ctx.quadraticCurveTo(0, 30, 28, -6)
  ctx.quadraticCurveTo(18, -14, 10, -11)
  ctx.quadraticCurveTo(0, -26, -10, -11)
  ctx.quadraticCurveTo(-18, -14, -28, -6)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  oval(ctx, -1, -8, 10, 5, '#fff0af')
  ctx.restore()
}

function teaAt(x: number, y: number) {
  if (y <= 71) return x < width / 2 ? 3 : 10
}

export function tea({ play, reduced }: SurfaceState) {
  const a = reduced ? 0 : play.left.press - play.left.rebound * 0.45
  const b = reduced ? 0 : play.right.press - play.right.rebound * 0.45
  return deck('mahjong', strike(142, 32 + a * 10), strike(385, 32 + b * 10), teaBase,
    ctx => ornaments(ctx, a, b), teaAt)
}
