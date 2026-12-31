import type { CatSkin } from '../skins'

type Ctx = CanvasRenderingContext2D
const gradients = new WeakMap<CatSkin, CanvasGradient>()

// 在填充路径的坐标系内投影身体纵轴。当前姿态只包含旋转、平移和沿局部轴的缩放。
export function coatPaint(ctx: Ctx, skin: CatSkin, torso?: DOMMatrix) {
  if (!skin.coatTop || !skin.coatBottom) return skin.coat
  const cached = !torso && gradients.get(skin)
  if (cached) return cached
  const { c, d, e, f } = torso ?? { c: 0, d: 1, e: 0, f: 0 }
  const gradient = ctx.createLinearGradient(e - c * 0.52, f - d * 0.52, e + c * 0.42, f + d * 0.42)
  gradient.addColorStop(0, skin.coatTop)
  gradient.addColorStop(1, skin.coatBottom)
  if (!torso) gradients.set(skin, gradient)
  return gradient
}

// 异色只在掌端渐入，肩部保留下面的身体渐变。
export function tintPaw(
  ctx: Ctx,
  shape: Path2D,
  skin: CatSkin,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
) {
  const tint = ctx.createLinearGradient(x0, y0, x1, y1)
  tint.addColorStop(0, skin.paw + '00')
  tint.addColorStop(1, skin.paw)
  ctx.fillStyle = tint
  ctx.fill(shape)
}
