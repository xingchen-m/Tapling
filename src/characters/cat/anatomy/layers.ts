import type { Ctx } from '../standard/atlas'
import { sheet } from '../standard/atlas'

// 幽灵皮肤只在合成时使用一次透明度。设备先画在主画布，避免相交的爪子把半透明毛色叠深。
let ghost: Ctx | undefined
export function bodyLayer(ctx: Ctx, opacity: number) {
  if (opacity >= 1) return ctx
  const { width, height } = ctx.canvas
  if (!ghost || ghost.canvas.width !== width || ghost.canvas.height !== height) ghost = sheet(width, height)
  ghost.resetTransform()
  ghost.clearRect(0, 0, width, height)
  ghost.setTransform(ctx.getTransform())
  return ghost
}

export function occlude(ctx: Ctx, layer: Ctx) {
  if (layer === ctx) return
  layer.save()
  layer.resetTransform()
  layer.globalCompositeOperation = 'destination-out'
  layer.drawImage(ctx.canvas, 0, 0)
  layer.restore()
}

export function composite(ctx: Ctx, layer: Ctx, opacity: number) {
  if (layer === ctx) return
  ctx.save()
  ctx.resetTransform()
  ctx.globalAlpha *= opacity
  ctx.drawImage(layer.canvas, 0, 0)
  ctx.restore()
}

export function project(ctx: Ctx, width: number, height: number, hat: boolean, flipped: boolean, tilt: number) {
  const unit = Math.min(width / 612, height / (352 + (hat ? 91 : 0)))
  const viewport = ctx.getTransform()
  ctx.clearRect(0, 0, width, height)
  ctx.save()
  const top = (height - 352 * unit) * (hat ? 0.95 : 0.78)
  ctx.translate(width / 2, top)
  ctx.scale(flipped ? -unit : unit, unit)
  ctx.translate(-306, 0)
  if (tilt) {
    ctx.translate(306, 205)
    ctx.rotate(Math.max(-0.11, Math.min(0.11, tilt)))
    ctx.translate(-306, -205)
  }
  return { viewport, world: ctx.getTransform(), headroom: top / unit }
}

let clip: Path2D | undefined
export function behindDesk(ctx: Ctx, body: DOMMatrix) {
  ctx.save()
  ctx.clip(clip ??= new Path2D('M-306 -500H918V316L-306 100Z'))
  ctx.transform(body.a, body.b, body.c, body.d, body.e, body.f)
}
