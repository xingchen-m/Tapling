import type { HatPose } from './hat'
import { ScarfMotion } from './scarf'

type Layer = 'back' | 'front'
type Paint = string | CanvasGradient
const limit = (value: number) => Math.max(-1, Math.min(1, value))

// 沿用布料的阻尼解。耳根跟着头动，末端受耳根牵引，不能直接跟着头部同相转动。
export class HeadwearMotion {
  private readonly root = new ScarfMotion()
  private readonly tip = new ScarfMotion()

  reset() {
    this.root.reset()
    this.tip.reset()
  }

  sample(time: number, lift: number) {
    // 急转时保留弹簧内部的速度，只限制实际绘制的摆幅，避免绒球扫出边界。
    const swing = limit(this.root.sample(time * 1.36, lift))
    const secondary = limit(this.tip.sample(time * 0.87, swing))
    return { swing, secondary }
  }
}

const embroidery = new Map<string, Path2D>()

function path(d: string) {
  let shape = embroidery.get(d)
  if (!shape) {
    shape = new Path2D(d)
    embroidery.set(d, shape)
  }
  return shape
}

function fill(ctx: CanvasRenderingContext2D, d: string, color: Paint, edge?: string, width = 2.6) {
  const shape = path(d)
  ctx.fillStyle = color
  ctx.fill(shape)
  if (edge) {
    ctx.strokeStyle = edge
    ctx.lineWidth = width
    ctx.stroke(shape)
  }
}

function stroke(ctx: CanvasRenderingContext2D, d: string, color: string, width: number) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke(path(d))
}

function bead(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: Paint) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, 2 * Math.PI)
  ctx.fill()
}

function dye(ctx: CanvasRenderingContext2D, top: number, bottom: number, ...colors: string[]) {
  const wash = ctx.createLinearGradient(0, top, 0, bottom)
  colors.forEach((color, i) => wash.addColorStop(i / (colors.length - 1), color))
  return wash
}

function place(ctx: CanvasRenderingContext2D, pose: HatPose) {
  ctx.save()
  ctx.translate(pose.x, pose.y)
  ctx.rotate(pose.tilt)
  ctx.scale(pose.radius / 100, pose.radius / 100)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
}

function lining(ctx: CanvasRenderingContext2D, color: string, edge: string) {
  fill(ctx, 'M-99 0Q-95 -27 0 -25Q95 -27 99 0C90 13 -90 13 -99 0Z', color, edge)
}

// 帽尖折在帽身前。折痕和下摆共用同一个端点，绒球再从端点下垂一小段。
function santaFold(ctx: CanvasRenderingContext2D, pose: HatPose, wool: Paint) {
  const bend = pose.swing
  const lag = pose.secondary ?? 0
  const x = -106 - 2 * bend
  const y = -26 + 14 * bend
  ctx.beginPath()
  ctx.moveTo(30, -49)
  ctx.bezierCurveTo(-11, -73, -66, -96 + 5 * bend, x - 5, y - 3)
  ctx.lineTo(x + 5, y + 4)
  ctx.quadraticCurveTo(-67, -56 + 8 * bend, -49, -51)
  ctx.quadraticCurveTo(-22, -60, 30, -49)
  ctx.fillStyle = dye(ctx, -73, -32, '#ff7560', '#e82931', '#99162c')
  ctx.fill()
  ctx.strokeStyle = '#91172b'
  ctx.lineWidth = 2.8
  ctx.stroke()
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(0.38 * lag)
  ctx.translate(0, 12 + 5 * lag)
  fill(
    ctx,
    'M-17 -2Q-19 -11 -10 -12Q-6 -21 1 -16Q9 -19 13 -11Q21 -8 16 -1Q20 6 12 10Q10 18 2 16Q-4 20 -10 14Q-17 15 -16 6Q-21 2 -17 -2Z',
    wool,
    '#90605b',
  )
  fill(ctx, 'M-15 1Q-6 10 0 4Q8 8 16 -2Q15 6 10 7Q9 14 2 12Q-5 17 -8 11Q-14 11 -15 1Z', '#ccd6e1')
  bead(ctx, -6, -7, 4.5, '#ffffff')
  ctx.restore()
}

export function drawSantaHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  if (layer === 'back') {
    lining(ctx, '#c5cedc', '#936663')
  } else {
    const velvet = dye(ctx, -67, -12, '#ff533f', '#df1927', '#97142c')
    fill(ctx, 'M-93 -10C-85 -47 -61 -64 -40 -66Q-14 -74 26 -51C54 -37 72 -45 95 -12Z', velvet, '#8c1c25')
    fill(ctx, 'M-77 -18Q-52 -53 -12 -50Q-46 -44 -58 -17M4 -34Q29 -20 72 -22L76 -16L6 -18Z', '#920e287a')
    fill(ctx, 'M-44 -27Q-34 -44 4 -48Q-23 -39 -28 -31Z', '#ff927187')
    const wool = dye(ctx, -21, 6, '#fffefa', '#fff3dc', '#b2c3db')
    fill(
      ctx,
      'M-98 0Q-104 -14 -90 -17Q-83 -24 -72 -21Q-65 -28 -51 -24Q-35 -31 -22 -26Q-12 -32 3 -27Q15 -32 28 -26Q39 -29 51 -23Q64 -26 73 -20Q83 -22 90 -16Q103 -13 99 0Q93 6 84 0Q71 3 64 -4Q52 0 43 -6Q30 -2 20 -7Q9 -3 1 -7Q-10 -2 -21 -7Q-39 -3 -43 -6Q-53 -1 -63 -4Q-75 2 -83 0Q-92 6 -98 0Z',
      wool,
      '#8f5956',
    )
    stroke(ctx, 'M-77 -16Q-66 -14 -56 -19M-30 -20Q-16 -24 1 -21', '#ffffff', 4.7)
    // 冬青钉在帽檐上，随整顶帽子转动。
    fill(
      ctx,
      'M56 -20Q42 -18 33 -34Q40 -32 42 -40Q55 -39 56 -20M56 -20Q64 -39 80 -33Q73 -29 79 -24Q66 -17 56 -20Z',
      '#127355',
      '#155044',
      2,
    )
    bead(ctx, 54, -17, 6, '#b21922')
    bead(ctx, 63, -20, 5.5, '#da182b')
    bead(ctx, 52, -19, 2, '#ffdb88')
    santaFold(ctx, pose, wool)
  }
  ctx.restore()
}
