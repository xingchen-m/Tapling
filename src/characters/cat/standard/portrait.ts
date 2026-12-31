import type { MascotSnapshot } from '../brain'
import type { RenderOptions } from '../renderer'
import type { HatPose } from '../outfits/hat'
import type { CapePose } from '../outfits/cape'
import type { ScarfPose } from '../outfits/scarf'
import { faceAccessory } from '../outfits/accessories'
import { drawCoat, type StandardPaint } from './coat'
import { applyMatrix, type BendPose } from '../anatomy/bend'
import type { Ctx } from './atlas'
import { frames } from './atlas.json'

type Wearable<T> = T & { draw(ctx: Ctx, pose: T, layer: 'back' | 'front'): void }
export interface Clothes {
  hat: Wearable<HatPose> | null
  cape: Wearable<CapePose> | null
  scarf: Wearable<ScarfPose> | null
}

export interface Expression {
  leftEye: number
  rightEye: number
  lookX: number
  lookY: number
}

const left = frames.leftEye, right = frames.rightEye
const eyeX = left.x + left.w / 2, eyeY = left.y + left.h / 2
const dx = right.x + right.w / 2 - eyeX, dy = right.y + right.h / 2 - eyeY
const eyeAngle = Math.atan2(dy, dx)
const spacing = Math.hypot(dx, dy) / 2

function drawFace(ctx: Ctx, art: StandardPaint, pose: Expression, snap: MascotSnapshot, opts: RenderOptions, mouth: number) {
  const expr = opts.dragActive ? 'wide' : snap.expression
  const moveX = opts.follow === false ? 0 : pose.lookX * 5
  const moveY = opts.follow === false ? 0 : pose.lookY * 4
  ctx.strokeStyle = ctx.fillStyle = art.eyes
  ctx.lineWidth = 5.6
  ctx.lineCap = 'round'
  function eye(tile: typeof frames.leftEye, blink: number) {
    const open = blink * opts.blink
    ctx.save()
    ctx.translate(tile.x + tile.w / 2 + moveX, tile.y + tile.h / 2 + moveY)
    if (art.glow && open > 0.13 && expr !== 'sleep') {
      ctx.shadowColor = art.glow
      ctx.shadowBlur = 6
    }
    if (expr === 'happy' || expr === 'sleep' || open < 0.13) {
      if (art.eyeRim) ctx.strokeStyle = art.eyeRim
      ctx.rotate(eyeAngle)
      const sign = expr === 'happy' ? -1 : 1
      ctx.beginPath()
      ctx.moveTo(-11, 0)
      ctx.quadraticCurveTo(0, sign * 11, 11, 0)
      ctx.stroke()
    } else if (expr === 'dizzy') {
      if (art.eyeRim) ctx.strokeStyle = art.eyeRim
      if (!opts.reducedMotion) ctx.rotate(opts.time * 5)
      ctx.beginPath()
      ctx.arc(0, 0, 11, 0, Math.PI * 1.8)
      ctx.quadraticCurveTo(-7, -5, 0, 2)
      ctx.stroke()
    } else {
      const size = expr === 'wide' ? 1.34 : 1
      const height = expr === 'drowsy' ? 0.46 : expr === 'focus' ? 0.83 : 1
      ctx.scale(size, open * size * height)
      if (art.eyeRim) {
        ctx.fillStyle = art.eyeRim
        ctx.beginPath()
        ctx.ellipse(0, 0, tile.w / 2 + 2, tile.h / 2 + 2, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      art.paint(ctx, tile, -tile.w / 2, -tile.h / 2)
    }
    ctx.restore()
  }
  eye(frames.leftEye, pose.leftEye)
  eye(frames.rightEye, pose.rightEye)
  const drive = opts.dragActive || opts.reducedMotion ? 0 : opts.effort ?? 0
  if (mouth || drive) {
    ctx.beginPath()
    ctx.ellipse(287, 149, 8 + drive * 6, 4 + mouth * 9 + drive * 6, 0.28, 0, Math.PI * 2)
    ctx.fill()
  } else art.paint(ctx, frames.mouth)
  const face = opts.outfit?.face
  if (!face || face === 'none') return
  ctx.save()
  // 镜框锚在眼窝上，表情、眨眼和转动视线不会挪动镜片。
  ctx.translate(eyeX + dx / 2, eyeY + dy / 2)
  ctx.rotate(eyeAngle)
  if (face === 'shades' && !opts.dragActive && !opts.reducedMotion && snap.surprise?.kind === 'shades') {
    ctx.translate(0, snap.surprise.weight * 22)
  }
  const scale = face === 'vr' ? 204 : 214
  ctx.scale(scale, scale)
  if (face === 'round' || face === 'monocle' || face === 'patch') ctx.translate(0, 0.014)
  faceAccessory(ctx, face, spacing / scale)
  ctx.restore()
}

let cheek: Path2D | undefined
let jaw: Path2D | undefined
let jawFill: Path2D | undefined

export function portrait(
  ctx: Ctx, art: StandardPaint, pose: Expression, snap: MascotSnapshot, opts: RenderOptions,
  { hat, cape, scarf }: Clothes, closeShoulder: boolean | 'palm', mouth: number,
  bend?: BendPose,
) {
  function wear<T>(item: Wearable<T> & T, layer: 'back' | 'front', transform?: DOMMatrix) {
    if (transform) {
      ctx.save()
      applyMatrix(ctx, transform)
    }
    item.draw(ctx, item, layer)
    if (transform) ctx.restore()
  }
  if (cape) wear(cape, 'back', bend?.face)
  if (hat) wear(hat, 'back', bend?.hat)
  if (scarf) wear(scarf, 'back', bend?.face)
  if (bend) {
    ctx.save()
    ctx.clip(bend.area)
    drawCoat(ctx, art.coat)
    ctx.restore()
    ctx.lineWidth = 6.1
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.strokeStyle = art.edge
    ctx.stroke(bend.edge)
  } else art.paint(ctx, frames.body)
  // 标准图的左边缘由握鼠的前臂闭合。离开鼠标后补上短脸颊，遮住原来的开口。
  if (closeShoulder === 'palm') {
    // P1 的掌心自带外缘，只补原来被鼠标手遮住的毛色。外轮廓留给上层手掌。
    ctx.save()
    ctx.clip(cheek ??= new Path2D('M174 106 L192 119 L195 186 L140 176 L151 124 Z'))
    drawCoat(ctx, art.coat)
    ctx.restore()
  } else if (closeShoulder) {
    jaw ??= new Path2D('M173 109 Q139 146 120 194')
    if (!jawFill) {
      jawFill = new Path2D(jaw)
      jawFill.lineTo(207, 211)
      jawFill.lineTo(194, 109)
    }
    ctx.save()
    ctx.clip(jawFill)
    drawCoat(ctx, art.coat)
    ctx.restore()
    ctx.strokeStyle = art.edge
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.stroke(jaw)
  }
  // 眼睛和镜片在头盔玻璃、衣领后面，避免眨眼或转头时浮到衣料上。
  ctx.save()
  if (bend) applyMatrix(ctx, bend.face)
  drawFace(ctx, art, pose, snap, opts, mouth)
  ctx.restore()
  if (hat) wear(hat, 'front', bend?.hat)
  if (cape) wear({
    ...cape, x: 303, y: scarf ? 180 : 174, radius: 103, depth: 68,
  }, 'front', bend?.face)
  if (scarf) wear(scarf, 'front', bend?.face)
}
