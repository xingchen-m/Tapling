import type { Ctx } from '../standard/atlas'

export const slope = 108 / 612
export const rim = (x: number) => 154 + x * slope

// 同一套局部坐标用于键帽、爪尖、按压特效及命中。仅在布置工位时构造，逐帧避免求逆矩阵。
export function plane(x: number, y: number, a = 1, b = slope, c = -0.36, d = 1) {
  const det = a * d - b * c
  return {
    apply(ctx: Ctx) {
      ctx.transform(a, b, c, d, x, y)
    },
    project(u: number, v: number) {
      return { x: x + a * u + c * v, y: y + b * u + d * v }
    },
    local(px: number, py: number) {
      const dx = px - x, dy = py - y
      return { x: (dx * d - dy * c) / det, y: (dy * a - dx * b) / det }
    },
  }
}

export function inPanel(x: number, y: number, width: number, height: number, radius: number) {
  const dx = Math.max(0, radius - x, x + radius - width)
  const dy = Math.max(0, radius - y, y + radius - height)
  return dx * dx + dy * dy <= radius * radius
}

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}

export function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}
