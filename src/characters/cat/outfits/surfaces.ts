import type { MascotDesk } from '../../../shared/model'
import type { PlayPose } from '../anatomy/paws'
type Ctx = CanvasRenderingContext2D
const dark = '#302c3b'
const sides = ['left', 'right'] as const
let table: { base: Path2D; top: Path2D; hit: Path2D } | undefined
function outline(y: number, height: number) {
  const shape = new Path2D()
  shape.roundRect(-1.06, y, 2.12, height, 0.055)
  return shape
}
function oval(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.beginPath()
  ctx.ellipse(x, y, w, h, 0, 0, 2 * Math.PI)
  ctx.fillStyle = color
  ctx.fill()
}
function drums(ctx: Ctx, play: PlayPose) {
  const shape = new Path2D()
  for (const side of sides) {
    const x = side === 'left' ? -0.497 : 0.356
    const y = 0.092 + play[side].press * 0.038
    const barrel = new Path2D()
    barrel.moveTo(x - 0.413, y)
    barrel.lineTo(x - 0.315, 0.442)
    barrel.quadraticCurveTo(x, 0.61, x + 0.315, 0.442)
    barrel.lineTo(x + 0.413, y)
    barrel.closePath()
    const finish = ctx.createLinearGradient(x - 0.4, 0, x + 0.4, 0)
    finish.addColorStop(0, '#964f32')
    finish.addColorStop(0.35, '#ffcc85')
    finish.addColorStop(1, '#b36333')
    ctx.fillStyle = finish
    ctx.fill(barrel)
    ctx.stroke(barrel)
    shape.addPath(barrel)
    for (const d of [-1, 1]) {
      ctx.fillStyle = dark
      ctx.fillRect(x + d * 0.259 - 0.024, 0.187, 0.048, 0.283)
      ctx.fillStyle = '#eee2cc'
      ctx.fillRect(x + d * 0.259 - 0.009, 0.209, 0.018, 0.175)
    }
    oval(ctx, x, y + 0.045, 0.421, 0.161, dark)
    oval(ctx, x, y, 0.417, 0.155, '#ffe4bc')
    ctx.stroke()
    shape.ellipse(x, y, 0.417, 0.155, 0, 0, 2 * Math.PI)
    shape.closePath()
    oval(ctx, x, y, 0.36, 0.116, play[side].press ? '#fac17f' : '#fff2d8')
  }
  return shape
}

function keys(ctx: Ctx, play: PlayPose, piano: boolean) {
  const count = piano ? 14 : 16
  const w = 2 / count
  for (let i = 0; i < count; i++) {
    const x = -1 + i * w
    const pressed =
      play[x < 0 ? 'left' : 'right'].press && Math.abs(x + w / 2 - (x < 0 ? -0.46 : 0.32)) < w * 0.78
    for (let row = 0; row < (piano ? 1 : 3); row++) {
      ctx.fillStyle = pressed ? '#ff936e' : piano ? '#fff' : `hsl(${i * 19 + row * 23} 78% 69%)`
      ctx.fillRect(x, 0.025 + row * 0.09 + (pressed ? 0.016 : 0), w - 0.012, piano ? 0.254 : 0.071)
    }
  }
  if (piano)
    for (let i = 1; i < count; i++)
      if (i % 7 !== 0 && i % 7 !== 3) {
        ctx.fillStyle = dark
        ctx.fillRect(-1 + i * w - 0.035, 0.018, 0.07, 0.15)
      }
}

// 坐标原点为桌沿中心。返回实际轮廓，供衣领遮挡和点击检测共用。
export function paintSurface(ctx: Ctx, kind: MascotDesk, play: PlayPose, night: boolean) {
  ctx.strokeStyle = dark
  ctx.lineWidth = 0.028
  if (kind === 'bongo') return drums(ctx, play)
  const { base, top, hit } = (table ??= {
    base: outline(0.065, 0.31),
    top: outline(0, 0.31),
    hit: outline(0, 0.375),
  })
  const wood = kind === 'wood'
  ctx.fillStyle = wood ? (night ? '#996648' : '#ce9360') : '#484451'
  if (wood) ctx.strokeStyle = '#60484e'
  ctx.fill(base)
  ctx.stroke(base)
  if (wood) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 0.31)
    gradient.addColorStop(0, night ? '#c29270' : '#f1c996')
    gradient.addColorStop(1, night ? '#e1b18b' : '#ffe4bb')
    ctx.fillStyle = gradient
  } else ctx.fillStyle = dark
  ctx.fill(top)
  ctx.stroke(top)
  if (kind === 'piano' || kind === 'rgb') keys(ctx, play, kind === 'piano')
  else
    for (const side of sides) {
      const x = side === 'left' ? -0.46 : 0.32
      const press = play[side].press
      if (kind === 'dj') {
        oval(ctx, x, 0.15, 0.32, 0.136, '#84799e')
        oval(ctx, x, 0.15, 0.28, 0.114, '#181526')
        oval(ctx, x, 0.15, 0.1, 0.05, press ? '#fff' : '#e888ac')
        ctx.fillStyle = '#c7bff8'
        ctx.fillRect(x + (press ? -0.24 : 0.16), 0.137, 0.088, 0.023)
      } else if (kind === 'arcade') {
        for (let i = -1; i <= 1; i++)
          oval(
            ctx,
            x + i * 0.222,
            0.16,
            0.095,
            0.067,
            press ? '#fff' : ['#ec6862', '#f8cb58', '#6ecdb7'][i + 1],
          )
      } else if (press) oval(ctx, x, 0.146, 0.2, 0.052, 'rgba(94,50,35,.24)')
    }

  return hit
}
