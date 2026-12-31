type Ctx = CanvasRenderingContext2D
type Paint = string | CanvasGradient

export function dye(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, ...stops: string[]) {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1)
  stops.forEach((color, i) => gradient.addColorStop(i / Math.max(1, stops.length - 1), color))
  return gradient
}

export function stroke(ctx: Ctx, path: Path2D, color: string, width: number) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke(path)
}

export function fillPath(ctx: Ctx, d: string, fill: Paint, edge?: string, width = 3) {
  const path = new Path2D(d)
  ctx.fillStyle = fill
  ctx.fill(path)
  if (edge) stroke(ctx, path, edge, width)
}

export function circle(ctx: Ctx, x: number, y: number, r: number, fill: Paint, edge?: string, width = 2.4) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  if (edge) {
    ctx.strokeStyle = edge
    ctx.lineWidth = width
    ctx.stroke()
  }
}
