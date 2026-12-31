import type { Point } from '../../../../shared/types'

// 以 P0 的 612 × 352 画布为坐标系，角度为弧度。手型没有伸长和弯曲参数。
export interface PawPose extends Point {
  readonly turn: number
}

export interface PropPose {
  readonly left: PawPose
  readonly right: PawPose
  readonly offset?: Point
  readonly lift?: number
  readonly blink?: number
  readonly mouth?: number
  paint(art: PropArt): void
}

export const paper = '#fff6df'
export const ink = '#503d35'
export const red = '#c8492c'

export function ease(t: number) {
  const u = Math.max(0, Math.min(1, t))
  return u * u * (3 - 2 * u)
}

export function pulse(t: number, start: number, peak: number, release: number, end: number) {
  return ease((t - start) / (peak - start)) - ease((t - release) / (end - release))
}

// 鱼和杯子共用捧起的姿势。杯把占了一点空间，双爪分别向内收。
export function cradle(x: number, y: number, cup = false) {
  const turn = y * 0.008
  const dy = cup ? y - 4 : y
  return {
    offset: { x, y },
    left: { x: 248 + x + (cup ? 10 : 0), y: 199 + dy, turn },
    right: { x: 329 + x - (cup ? 8 : 0), y: 214 + dy, turn: -turn },
  }
}

// 只收集道具实体的命中轮廓。绘制装饰线和花纹时不扩大可点击区域。
export class PropArt {
  readonly shape = new Path2D()
  constructor(readonly ctx: CanvasRenderingContext2D) {
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.strokeStyle = ink
    ctx.lineWidth = 0.014
  }

  fill(path: Path2D, color: string) {
    this.shape.addPath(path)
    this.ctx.fillStyle = color
    this.ctx.fill(path)
    this.ctx.stroke(path)
  }

  box(x: number, y: number, w: number, h: number, color: string) {
    const path = new Path2D()
    path.roundRect(x, y, w, h, 0.035)
    this.fill(path, color)
  }

  oval(x: number, y: number, w: number, h: number, color: string) {
    const path = new Path2D()
    path.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    this.fill(path, color)
  }

  line(points: [number, number][], color = ink, width = 0.014, alpha = 1) {
    const ctx = this.ctx
    ctx.save()
    ctx.globalAlpha *= alpha
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
    ctx.restore()
  }
}
