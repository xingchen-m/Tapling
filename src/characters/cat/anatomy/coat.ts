import { markings, type CatSkin } from '../skins'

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

// 接触面之上的毛色正常叠在键鼠、道具上。其余部分的半透明皮肤只合成一次。
export function limbCoat(ctx: Ctx, skin: CatSkin, torso: DOMMatrix, surface: Path2D | number) {
  let air: Path2D | CanvasGradient | undefined
  if (skin.alpha !== undefined) {
    if (typeof surface === 'number') {
      // 桌面沿整条掌宽相交，在靠近桌沿时渐变到接触色，避免出现横切亮边。
      air = ctx.createLinearGradient(0, surface - 0.14, 0, surface)
      air.addColorStop(0, '#000')
      air.addColorStop(1, '#0000')
    } else {
      air = new Path2D()
      air.rect(-3, -3, 6, 6)
      air.addPath(surface)
    }
  }
  return { base: coatPaint(ctx, skin, torso), skin, torso, air }
}

export type LimbCoat = ReturnType<typeof limbCoat>

export function fillLimb(ctx: Ctx, shape: Path2D, coat: LimbCoat, pattern: Path2D | null = shape) {
  ctx.fillStyle = coat.base
  ctx.fill(shape)
  if (coat.air && coat.skin.alpha !== undefined) {
    // 先遮住原有身体描边，再对毛色统一施加透明度。两层 90% 直接叠加会变成 99%。
    ctx.save()
    if (coat.air instanceof Path2D) ctx.clip(coat.air, 'evenodd')
    else ctx.fillStyle = coat.air
    ctx.globalAlpha = 1 - coat.skin.alpha
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fill(shape)
    ctx.restore()
  } else if (pattern) markings(ctx, coat.skin, pattern, coat.torso)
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
  if (skin.alpha === undefined) ctx.fill(shape)
  else {
    ctx.save()
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fill(shape)
    ctx.restore()
  }
}
