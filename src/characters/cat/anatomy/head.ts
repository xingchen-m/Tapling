import { faceAccessory } from '../outfits/accessories'
import type { MascotFace } from '../../../shared/model'
import { markings, type CatSkin } from '../skins'
import type { MascotExpression } from '../../../shared/types'
import { CAT_DESK_TILT } from './desk'
import { bareCheek, cappedCheek, rightCheek } from './cheeks'
import { coatPaint } from './coat'

const circle = 2 * Math.PI

type Pose = { lookX: number; lookY: number; leftEye: number; rightEye: number; hide: number }

// 帽子压住额头时，耳尖向外展，保留一高一低的轮廓。头和内耳沿用同一套局部坐标。
function shapes() {
  const unit = new DOMMatrix().scaleSelf(0.001)
  function path(d: string) {
    const shape = new Path2D()
    shape.addPath(new Path2D(d), unit)
    return shape
  }
  // 键鼠和道具姿势的肩根沿这两段脸颊滑动。
  function body(hat: boolean) {
    const left = hat ? cappedCheek : bareCheek
    const bottom = 'Q687 411 336 403 L-507 388 Q-635 382 ' + left.start
    return path('M' + left.start + left.path + crown(hat) + rightCheek.path + bottom + 'Z')
  }
  // 左侧从耳根直接接前臂，右侧保留爪子后方的一小段侧腹。
  function restingBody(hat: boolean) {
    const rim = (hat ? 'M-481 -245' : 'M-341 -322') + crown(hat) + 'Q790 112 820 490'
    return { rim: path(rim), fill: path(rim + 'L-410 490Z') }
  }
  function crown(hat: boolean) {
    return hat
      ? 'Q-498 -404 -489 -523 Q-486 -545 -459 -538 Q-302 -508 -205 -422 C-83 -488 197 -482 338 -388 Q477 -461 605 -467 Q628 -466 629 -439 Q660 -251 ' + rightCheek.start
      : 'Q-316 -470 -264 -552 Q-255 -570 -231 -560 Q-104 -514 -43 -416 C103 -426 304 -396 430 -312 Q529 -377 626 -383 Q648 -383 651 -362 Q687 -189 ' + rightCheek.start
  }
  const outlines = { bare: restingBody(false), capped: restingBody(true) }
  return {
    outlines,
    head: body(false),
    ears: path(
      'M-278 -347 Q-259 -438 -227 -486 Q-181 -473 -107 -394 Q-212 -388 -278 -347 M481 -270 Q548 -315 604 -316 Q629 -213 620 -123 Q558 -228 481 -270',
    ),
    capped: body(true),
    folded: path(
      'M-433 -301 Q-448 -388 -428 -474 Q-356 -461 -281 -394 Q-360 -365 -433 -301 M419 -349 Q511 -406 572 -406 Q598 -314 597 -220 Q515 -321 419 -349',
    ),
    smile: path('M-124 -12 Q-105 60 -31 3 Q-12 -15 0 -1 Q49 75 123 -1'),
    happy: path('M-56 10 Q-3 -67 54 10'),
    sleeping: path('M-59 -10 Q-3 49 56 -13'),
    spiral: path('M-4 0Q-16 -32 15 -18C57 -3 20 51 -25 29C-86 -3 -19 -86 38 -39'),
  }
}

let art: ReturnType<typeof shapes> | undefined

export function drawCatHead(
  ctx: CanvasRenderingContext2D,
  bounce: number,
  hat: boolean,
  striking: boolean,
  skin: CatSkin,
) {
  const parts = (art ??= shapes())
  const pose = striking ? (hat ? parts.outlines.capped : parts.outlines.bare) : undefined
  const body = pose?.fill ?? (hat ? parts.capped : parts.head)
  ctx.save()
  ctx.translate(0, bounce)
  ctx.lineJoin = 'round'
  if (skin.alpha !== undefined) ctx.globalAlpha *= skin.alpha
  ctx.fillStyle = coatPaint(ctx, skin)
  ctx.strokeStyle = skin.edge
  ctx.lineWidth = skin.line
  ctx.fill(body)
  markings(ctx, skin, body)
  ctx.shadowColor = 'transparent'
  if (pose) {
    ctx.lineCap = 'round'
    ctx.stroke(pose.rim)
  } else ctx.stroke(body)
  ctx.fillStyle = skin.earFill ?? skin.pad
  if (skin.ears) ctx.fill(hat ? parts.folded : parts.ears)
  ctx.restore()
  return body
}

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry = rx, angle = 0) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, angle, 0, circle)
  ctx.fill()
}

export function drawCatFace(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  expr: MascotExpression,
  blink: number,
  dressed: boolean,
  time: number,
  striking: boolean,
  skin: CatSkin,
  face: MascotFace,
  slide = 0,
  yawn = 0,
  drive = 0,
  exhale = 0,
) {
  const parts = (art ??= shapes())
  // 趴着时五官贴近桌沿，戴颈饰或缩肩时抬到领口上方，嘴角仍能看清。
  ctx.save()
  ctx.translate(
    (striking ? -0.026 : 0.005) + pose.lookX * 0.025,
    (dressed || striking ? -0.052 : -0.003) + pose.lookY * 0.016 - pose.hide * 0.1,
  )
  ctx.rotate(striking ? 0.045 : 0.083)
  ctx.fillStyle = skin.blushColor ?? '#fbe1e5'
  if (skin.blush && !striking) oval(ctx, -0.385, 0.038, 0.078, 0.051, 0.21)
  if (skin.blush && !striking) oval(ctx, 0.387, 0.03, 0.08, 0.052, -0.17)
  if (drive || exhale) {
    ctx.save()
    ctx.globalAlpha *= Math.min(1, drive * .86 + exhale * .48)
    ctx.fillStyle = '#ff8992'
    for (const side of [-1, 1]) oval(ctx, side * .36, .052, .084, .041, -side * .16)
    ctx.restore()
  }
  ctx.fillStyle = ctx.strokeStyle = skin.eyes
  ctx.lineWidth = skin.line + 0.008
  ctx.lineCap = ctx.lineJoin = 'round'
  // A single contour keeps the mouth solid while the smile opens and relaxes.
  ctx.save()
  const openMouth = Math.min(1, drive + exhale + yawn)
  ctx.scale(.78, .84)
  if (!openMouth) ctx.stroke(parts.smile)
  else {
    const w = .124 - .016 * drive - .084 * exhale - .06 * yawn
    const h = .154 * drive + .099 * exhale + .17 * yawn
    const curl = 1 - openMouth
    ctx.lineWidth *= 1 - .41 * openMouth
    ctx.beginPath()
    ctx.moveTo(-w, -.01 * curl)
    ctx.quadraticCurveTo(-w * .78, .06 * curl, -w * .25, .003 * curl)
    ctx.quadraticCurveTo(-w * .1, -.015 * curl, 0, 0)
    ctx.quadraticCurveTo(w * .39, .075 * curl, w, 0)
    if (openMouth > .2) {
      const cheek = w * (curl + .88 * (exhale + yawn))
      ctx.bezierCurveTo(cheek, h, -cheek, h, -w, -.01 * curl)
      ctx.fill()
    }
    ctx.stroke()
    if (drive + yawn > .42) {
      ctx.clip()
      ctx.fillStyle = '#ffa3ac'
      oval(ctx, 0, h * .59, w * .46, h * .21)
    }
  }
  ctx.restore()
  for (const side of [-1, 1]) {
    const open = side < 0 ? pose.leftEye : pose.rightEye
    ctx.save()
    ctx.translate((striking ? 0.235 : 0.247) * side, -0.014)
    if (skin.eyeGlow) {
      ctx.shadowColor = skin.eyeGlow
      ctx.shadowBlur = 8
    }
    if (drive > 0 && open > .15) {
      // Bright eyes and raised outer corners, without an angry frown.
      ctx.rotate(-side * drive * .2)
      const r = .049 + .026 * drive
      const h = Math.max(.012, r * open * blink)
      oval(ctx, 0, 0, r, h)
      if (h > .032) {
        ctx.fillStyle = '#fffaf0'
        oval(ctx, -.018, -.018, .021 * drive)
        oval(ctx, .023, .016, .01 * drive)
      }
    } else if (expr === 'happy') ctx.stroke(parts.happy)
    else if (expr === 'sleep' || open < 0.15) ctx.stroke(parts.sleeping)
    else if (expr === 'dizzy') {
      ctx.rotate(time * side * 5)
      ctx.lineWidth = 0.024
      ctx.stroke(parts.spiral)
    } else {
      const r = expr === 'wide' ? 0.069 : 0.049
      const lid = expr === 'drowsy' ? 0.46 : expr === 'focus' ? 0.87 : 1
      oval(ctx, 0, 0, r, Math.max(0.014, r * lid * open * blink))
    }
    ctx.restore()
  }
  if (slide) ctx.translate(0, slide)
  faceAccessory(ctx, face, striking ? 0.235 : 0.247)
  ctx.restore()
}

// 下蹲先收回爪子，之后只允许耳尖和帽顶从倾斜桌沿后探出。头与前爪分别裁切，拍下时掌尖可以越过桌沿。
export function clipCat(ctx: CanvasRenderingContext2D, desk: DOMMatrix, cutoff: number) {
  ctx.translate(0, cutoff)
  ctx.rotate(CAT_DESK_TILT)
  ctx.beginPath()
  ctx.rect(-2, -2, 4, 2)
  ctx.clip()
  ctx.setTransform(desk)
}
