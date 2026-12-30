import type { MascotFace } from '../../../shared/model'
import type { HatPose } from './hat'

type Ctx = CanvasRenderingContext2D
const edge = '#292532'
function disc(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}

export function headpiece(kind: 'crown' | 'phones' | 'frog' | 'hood') {
  return (ctx: Ctx, pose: HatPose, layer: 'front' | 'back') => {
    if (layer === 'back') return
    ctx.save()
    ctx.translate(pose.x + 0.045, pose.y)
    ctx.rotate(pose.tilt + 0.04 * pose.swing)
    ctx.lineJoin = 'round'
    ctx.lineWidth = 0.032
    ctx.strokeStyle = edge
    if (kind === 'crown') {
      ctx.fillStyle = '#ffc458'
      ctx.beginPath()
      ctx.moveTo(-0.22, 0)
      for (const [x, y] of [
        [-0.3, -0.25],
        [-0.13, -0.16],
        [0, -0.36],
        [0.13, -0.16],
        [0.3, -0.25],
        [0.22, 0],
      ])
        ctx.lineTo(x, y)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      for (const x of [-0.29, 0, 0.29]) disc(ctx, x, x === 0 ? -0.36 : -0.25, 0.04, '#ff9140')
      disc(ctx, 0, -0.12, 0.05, '#dc4653')
    } else if (kind === 'phones') {
      ctx.beginPath()
      ctx.ellipse(0, 0.24, 0.58, 0.55, 0, Math.PI, Math.PI * 2)
      ctx.lineWidth = 0.09
      ctx.stroke()
      ctx.lineWidth = 0.024
      ctx.strokeStyle = '#ac9af9'
      ctx.stroke()
      for (const side of [-1, 1]) {
        ctx.beginPath()
        ctx.roundRect(side * 0.577 - 0.094, 0.135, 0.188, 0.324, 0.08)
        ctx.fillStyle = '#393449'
        ctx.fill()
        disc(ctx, side * 0.577, 0.295, 0.065, '#a995f0')
      }
    } else {
      const frog = kind === 'frog'
      ctx.fillStyle = frog ? '#91ce74' : '#464058'
      ctx.beginPath()
      ctx.ellipse(0, 0.15, 0.657, 0.5, 0, Math.PI, Math.PI * 2)
      ctx.quadraticCurveTo(0, -0.213, -0.657, 0.15)
      ctx.fill()
      ctx.stroke()
      if (frog)
        for (const x of [-0.31, 0.31]) {
          disc(ctx, x, -0.295, 0.148, '#91ce74')
          disc(ctx, x, -0.295, 0.102, '#fff')
          disc(ctx, x, -0.295, 0.052, edge)
        }
      else
        for (const x of [-0.593, 0.593]) {
          ctx.beginPath()
          ctx.roundRect(x - 0.07, 0.08, 0.14, 0.39, 0.065)
          ctx.fill()
          ctx.stroke()
        }
    }
    ctx.restore()
  }
}

export function faceAccessory(ctx: Ctx, face: MascotFace, spacing: number) {
  if (face === 'none') return
  ctx.save()
  ctx.translate(0, -0.025)
  ctx.lineWidth = 0.024
  ctx.strokeStyle = ctx.fillStyle = edge
  if (face === 'vr') {
    ctx.beginPath()
    ctx.roundRect(-0.42, -0.136, 0.84, 0.214, 0.075)
    ctx.fill()
    ctx.fillStyle = '#78deee'
    ctx.fillRect(-0.32, -0.07, 0.64, 0.035)
  } else if (face === 'bandage') {
    ctx.translate(0.34, 0.094)
    ctx.rotate(-0.4)
    ctx.fillStyle = '#e29f71'
    ctx.beginPath()
    ctx.roundRect(-0.104, -0.045, 0.208, 0.09, 0.035)
    ctx.fill()
    ctx.fillStyle = '#ffeddb'
    ctx.fillRect(-0.041, -0.037, 0.082, 0.074)
  } else if (face === 'patch') {
    ctx.beginPath()
    ctx.moveTo(-0.35, -0.22)
    ctx.lineTo(0.52, 0.06)
    ctx.stroke()
    disc(ctx, spacing, 0, 0.12, edge)
    disc(ctx, spacing - 0.038, -0.034, 0.023, '#fff')
  } else {
    for (const sign of [-1, 1]) {
      const x = spacing * sign
      if (face === 'blush') {
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = '#ff7992'
          ctx.beginPath()
          ctx.moveTo(x * 1.35 + i * 0.04 - 0.04, 0.066)
          ctx.lineTo(x * 1.35 + i * 0.04 - 0.062, 0.115)
          ctx.stroke()
        }
      } else if (face === 'round') {
        ctx.beginPath()
        ctx.arc(x, 0, 0.108, 0, Math.PI * 2)
        ctx.stroke()
      } else {
        ctx.fillStyle = edge
        ctx.fillRect(x - 0.156, -0.084, 0.312, 0.125)
        ctx.fillRect(x - 0.113, 0.04, 0.226, 0.04)
        ctx.fillStyle = '#fff'
        ctx.fillRect(x - 0.092, -0.057, 0.044, 0.044)
        ctx.fillRect(x - 0.048, -0.013, 0.044, 0.044)
      }
    }
    if (face !== 'blush') {
      ctx.fillStyle = edge
      ctx.fillRect(-spacing + 0.1, -0.067, spacing * 2 - 0.2, 0.026)
    }
  }
  ctx.restore()
}
