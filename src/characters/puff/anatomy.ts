import type { StationMode } from '../../shared/stations'
import type { MascotDesk } from '../../shared/model'
import type { PuffSkin } from './skins'

export type PuffMove = 'scream' | 'flop' | 'frenzy' | 'cheer' | 'nap'
export type PuffMood = 'normal' | 'happy' | 'focus' | 'scream' | 'nap'

export interface PuffPoseState {
  skin: PuffSkin
  mode: StationMode
  desk: MascotDesk
  dark: boolean
  reduced: boolean
  time: number
  blink: number
  lookX: number
  lookY: number
  leftTap: number
  rightTap: number
  mouseX: number
  mouseY: number
  mousePress: number
  keyLitCol: number
  keyLitRow: number
  keyLit: boolean
  comboHeat: number
  move?: PuffMove
  moveT: number
  mood: PuffMood
  wag: number
  bounce: number
  flipped: boolean
  dragging: boolean
  dragVx: number
}

const HALO = 'rgba(255, 252, 246, 0.92)'
const INK_W = 4.6
const HALO_EXTRA = 7

type Ctx = CanvasRenderingContext2D

function paintShape(
  ctx: Ctx,
  path: Path2D,
  fill: string | null,
  ink: string,
  width = INK_W,
  halo = false,
) {
  if (halo) {
    ctx.save()
    ctx.strokeStyle = HALO
    ctx.lineWidth = width + HALO_EXTRA
    ctx.stroke(path)
    ctx.restore()
  }
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill(path)
  }
  if (width > 0) {
    ctx.strokeStyle = ink
    ctx.lineWidth = width
    ctx.stroke(path)
  }
}

// 统一创建圆头涂鸦路径，少量断线留出马克笔手绘感。
function headOutline(): Path2D {
  const p = new Path2D()
  // 左耳外缘 -> 额顶 -> 右耳 -> 右颊毛簇 -> 下巴 -> 左颊毛簇
  p.moveTo(-42, -24)
  p.quadraticCurveTo(-50, -56, -42, -62)
  p.quadraticCurveTo(-30, -64, -18, -42)
  p.quadraticCurveTo(0, -47, 18, -42)
  p.quadraticCurveTo(30, -64, 42, -62)
  p.quadraticCurveTo(50, -56, 42, -24)
  // 右侧 3 簇炸毛颊线
  p.quadraticCurveTo(58, -20, 62, -11)
  p.quadraticCurveTo(54, -6, 56, -4)
  p.quadraticCurveTo(68, 2, 66, 12)
  p.quadraticCurveTo(58, 16, 55, 16)
  p.quadraticCurveTo(62, 24, 52, 32)
  // 圆润下颊
  p.quadraticCurveTo(28, 44, 0, 44)
  p.quadraticCurveTo(-28, 44, -52, 32)
  // 左侧 3 簇炸毛颊线
  p.quadraticCurveTo(-62, 24, -55, 16)
  p.quadraticCurveTo(-58, 16, -66, 12)
  p.quadraticCurveTo(-68, 2, -56, -4)
  p.quadraticCurveTo(-54, -6, -62, -11)
  p.quadraticCurveTo(-58, -20, -42, -24)
  p.closePath()
  return p
}

function earPatchLeft(): Path2D {
  const p = new Path2D()
  p.moveTo(-70, -70)
  p.lineTo(-10, -70)
  p.quadraticCurveTo(-8, -32, -18, -12)
  p.quadraticCurveTo(-32, 6, -48, 8)
  p.lineTo(-74, 10)
  p.closePath()
  return p
}

function earPatchRight(): Path2D {
  const p = new Path2D()
  p.moveTo(70, -70)
  p.lineTo(10, -70)
  p.quadraticCurveTo(8, -32, 18, -12)
  p.quadraticCurveTo(32, 6, 48, 8)
  p.lineTo(74, 10)
  p.closePath()
  return p
}

function tailPath(): Path2D {
  const p = new Path2D()
  p.moveTo(0, 0)
  p.bezierCurveTo(18, -2, 30, -14, 30, -29)
  p.quadraticCurveTo(31, -40, 22, -41)
  p.quadraticCurveTo(18, -37, 17, -34)
  p.quadraticCurveTo(14, -44, 6, -42)
  p.quadraticCurveTo(2, -36, 4, -30)
  p.quadraticCurveTo(-4, -35, -8, -26)
  p.quadraticCurveTo(-11, -13, -3, 0)
  p.closePath()
  return p
}

function bodyPath(fullBody: boolean): Path2D {
  const p = new Path2D()
  p.moveTo(-42, -8)
  if (!fullBody) {
    p.bezierCurveTo(-50, 12, -52, 42, -52, 66)
    p.lineTo(52, 66)
    p.bezierCurveTo(52, 42, 50, 12, 42, -8)
    p.closePath()
    return p
  }
  p.bezierCurveTo(-53, 8, -55, 36, -46, 54)
  p.quadraticCurveTo(-38, 63, -29, 63)
  // 左脚
  p.quadraticCurveTo(-29, 75, -18, 75)
  p.quadraticCurveTo(-8, 75, -8, 64)
  // 肚底
  p.quadraticCurveTo(0, 66, 8, 64)
  // 右脚
  p.quadraticCurveTo(8, 75, 18, 75)
  p.quadraticCurveTo(29, 75, 29, 63)
  p.quadraticCurveTo(38, 63, 46, 54)
  p.bezierCurveTo(55, 36, 53, 8, 42, -8)
  p.closePath()
  return p
}

function drawTail(ctx: Ctx, x: number, y: number, angle: number, skin: PuffSkin, halo: boolean) {
  const tail = tailPath()
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  if (halo) {
    ctx.strokeStyle = HALO
    ctx.lineWidth = INK_W + HALO_EXTRA
    ctx.stroke(tail)
  }
  ctx.fillStyle = skin.fur
  ctx.fill(tail)
  // 留出一点手绘断口：沿外缘描一圈并在尾巴根部留白。
  ctx.strokeStyle = skin.ink
  ctx.lineWidth = INK_W - 0.3
  ctx.beginPath()
  ctx.moveTo(4, -2)
  ctx.bezierCurveTo(20, -4, 30, -15, 30, -29)
  ctx.quadraticCurveTo(31, -40, 22, -41)
  ctx.quadraticCurveTo(18, -37, 17, -34)
  ctx.quadraticCurveTo(14, -44, 6, -42)
  ctx.quadraticCurveTo(2, -36, 4, -30)
  ctx.quadraticCurveTo(-4, -35, -8, -26)
  ctx.quadraticCurveTo(-11, -14, -5, -3)
  ctx.stroke()
  ctx.restore()
}

function drawBody(ctx: Ctx, fullBody: boolean, skin: PuffSkin, halo: boolean) {
  const path = bodyPath(fullBody)
  if (halo) {
    ctx.save()
    ctx.strokeStyle = HALO
    ctx.lineWidth = INK_W + HALO_EXTRA
    ctx.stroke(path)
    ctx.restore()
  }
  ctx.fillStyle = skin.body
  ctx.fill(path)
  ctx.strokeStyle = skin.ink
  ctx.lineWidth = INK_W
  if (fullBody) {
    ctx.stroke(path)
    // 脚趾短线
    ctx.lineWidth = 3.2
    ctx.beginPath()
    ctx.moveTo(-21, 70)
    ctx.lineTo(-21, 74)
    ctx.moveTo(-15, 70)
    ctx.lineTo(-15, 74)
    ctx.moveTo(15, 70)
    ctx.lineTo(15, 74)
    ctx.moveTo(21, 70)
    ctx.lineTo(21, 74)
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.moveTo(-42, -8)
    ctx.bezierCurveTo(-50, 12, -52, 42, -52, 62)
    ctx.moveTo(42, -8)
    ctx.bezierCurveTo(50, 12, 52, 42, 52, 62)
    ctx.stroke()
  }
}

function drawStandingArm(
  ctx: Ctx,
  side: -1 | 1,
  raise: number,
  wave: number,
  skin: PuffSkin,
  halo: boolean,
  showPad = false,
) {
  ctx.save()
  const sx = side * 44
  const sy = 8
  ctx.translate(sx, sy)
  const baseAngle = side * (0.26 - raise * 2.05) + wave
  ctx.rotate(baseAngle)
  const paw = new Path2D()
  paw.moveTo(-8, -6)
  paw.bezierCurveTo(-13, 12, -12, 28, -2, 34)
  paw.quadraticCurveTo(6, 36, 10, 26)
  paw.bezierCurveTo(13, 12, 11, -2, 6, -8)
  paw.closePath()
  if (halo) {
    ctx.strokeStyle = HALO
    ctx.lineWidth = INK_W + HALO_EXTRA
    ctx.stroke(paw)
  }
  ctx.fillStyle = skin.body
  ctx.fill(paw)
  // 故意留出腋下断口，保留涂鸦感。
  ctx.strokeStyle = skin.ink
  ctx.lineWidth = INK_W - 0.2
  ctx.beginPath()
  ctx.moveTo(-7, -2)
  ctx.bezierCurveTo(-13, 12, -12, 28, -2, 34)
  ctx.quadraticCurveTo(6, 36, 10, 26)
  ctx.bezierCurveTo(13, 14, 11, 2, 7, -4)
  ctx.stroke()

  if (showPad) {
    ctx.fillStyle = skin.pad
    ctx.beginPath()
    ctx.ellipse(0, 20, 5.2, 4.4, 0, 0, Math.PI * 2)
    ctx.fill()
    for (const dx of [-5.2, 0, 5.2]) {
      ctx.beginPath()
      ctx.arc(dx, dx === 0 ? 11.2 : 12.5, 2.2, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.moveTo(-3, 28)
    ctx.lineTo(-2, 33)
    ctx.moveTo(3, 27)
    ctx.lineTo(4, 32)
    ctx.stroke()
  }
  ctx.restore()
}

function drawSweatDrops(ctx: Ctx, skin: PuffSkin, time: number, reduced: boolean, intense: boolean) {
  const pulse = reduced ? 0 : Math.sin(time * 18) * 2.5
  const drops = intense
    ? [
        { x: -72, y: -32 + pulse, r: -0.6, s: 1.05 },
        { x: -68, y: -4 - pulse * 0.8, r: -0.95, s: 0.85 },
        { x: 72, y: -28 - pulse, r: 0.55, s: 1.1 },
        { x: 66, y: -2 + pulse * 0.7, r: 0.9, s: 0.82 },
      ]
    : [
        { x: 64, y: -28 - pulse * 0.6, r: 0.48, s: 0.92 },
        { x: 70, y: -6 + pulse * 0.4, r: 0.88, s: 0.72 },
      ]
  for (const d of drops) {
    ctx.save()
    ctx.translate(d.x, d.y)
    ctx.rotate(d.r)
    ctx.scale(d.s, d.s)
    const p = new Path2D('M0 -11 C5 -4 7 2 6 6 A6 6 0 1 1 -6 6 C-7 2 -5 -4 0 -11 Z')
    ctx.fillStyle = skin.sweat
    ctx.fill(p)
    ctx.fillStyle = 'rgba(255,255,255,0.62)'
    ctx.beginPath()
    ctx.ellipse(-2, 2.2, 1.5, 2.8, 0.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

function drawMotionLines(ctx: Ctx, x: number, y: number, side: -1 | 1, ink: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(side, 1)
  ctx.strokeStyle = ink
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.moveTo(0, -10)
  ctx.quadraticCurveTo(8, 0, 2, 12)
  ctx.moveTo(8, -6)
  ctx.quadraticCurveTo(14, 2, 9, 10)
  ctx.stroke()
  ctx.restore()
}

function drawHeadAndFace(ctx: Ctx, state: PuffPoseState, halo: boolean) {
  const { skin, mood, blink, lookX, lookY, time, reduced } = state
  const head = headOutline()
  if (halo) {
    ctx.save()
    ctx.strokeStyle = HALO
    ctx.lineWidth = INK_W + HALO_EXTRA
    ctx.stroke(head)
    ctx.restore()
  }
  ctx.fillStyle = skin.body
  ctx.fill(head)

  // 裁剪出对称的浅咖耳朵与额颊毛块，保留中间白色通天鼻纹。
  ctx.save()
  ctx.clip(head)
  ctx.fillStyle = skin.fur
  ctx.fill(earPatchLeft())
  ctx.fill(earPatchRight())
  ctx.restore()

  ctx.strokeStyle = skin.ink
  ctx.lineWidth = INK_W
  ctx.stroke(head)

  // 耳内小毛簇（Z 字形涂鸦笔触）
  ctx.lineWidth = 3.2
  ctx.beginPath()
  ctx.moveTo(-40, -34)
  ctx.lineTo(-33, -44)
  ctx.lineTo(-27, -38)
  ctx.lineTo(-22, -42)
  ctx.moveTo(40, -34)
  ctx.lineTo(33, -44)
  ctx.lineTo(27, -38)
  ctx.lineTo(22, -42)
  ctx.stroke()

  // 脸部跟随视线小幅偏移
  const gx = lookX * 5.2
  const gy = lookY * 3.4
  ctx.save()
  ctx.translate(gx, gy)

  // 腮红
  if (mood !== 'scream') {
    ctx.fillStyle = skin.cheek
    ctx.beginPath()
    ctx.ellipse(-28, 13, 8.2, 5.2, 0.08, 0, Math.PI * 2)
    ctx.ellipse(28, 13, 8.2, 5.2, -0.08, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.strokeStyle = skin.ink
  ctx.fillStyle = skin.ink

  if (mood === 'scream') {
    // 崩溃尖叫：> < 紧闭眼 + 小皱眉 + 大张粉红嘴 + 小虎牙
    ctx.lineWidth = 4.2
    ctx.beginPath()
    ctx.moveTo(-29, -5)
    ctx.lineTo(-17, 1)
    ctx.lineTo(-29, 7)
    ctx.moveTo(29, -5)
    ctx.lineTo(17, 1)
    ctx.lineTo(29, 7)
    ctx.stroke()

    // 皱眉短线
    ctx.lineWidth = 2.8
    ctx.beginPath()
    ctx.moveTo(-11, -13)
    ctx.quadraticCurveTo(-8, -9, -4, -12)
    ctx.moveTo(4, -15)
    ctx.quadraticCurveTo(9, -11, 13, -15)
    ctx.stroke()

    // 大嘴
    const mouth = new Path2D('M-16 8 C-17 0 -9 -2 0 1 C9 -2 17 0 16 8 C19 25 14 36 0 34 C-14 36 -19 25 -16 8 Z')
    ctx.fillStyle = skin.mouth
    ctx.fill(mouth)
    ctx.lineWidth = 3.4
    ctx.strokeStyle = skin.ink
    ctx.stroke(mouth)

    // 小虎牙
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.moveTo(6, 5)
    ctx.lineTo(10, 12)
    ctx.lineTo(13, 6)
    ctx.closePath()
    ctx.fill()

    ctx.restore()
    drawSweatDrops(ctx, skin, time, reduced, true)
    return
  }

  if (mood === 'happy') {
    ctx.lineWidth = 4.2
    ctx.beginPath()
    ctx.moveTo(-27, 4)
    ctx.quadraticCurveTo(-20, -7, -13, 4)
    ctx.moveTo(13, 4)
    ctx.quadraticCurveTo(20, -7, 27, 4)
    ctx.stroke()
  } else if (mood === 'nap') {
    ctx.lineWidth = 3.8
    ctx.beginPath()
    ctx.moveTo(-27, 2)
    ctx.quadraticCurveTo(-20, 6, -13, 2)
    ctx.moveTo(13, 2)
    ctx.quadraticCurveTo(20, 6, 27, 2)
    ctx.stroke()
  } else {
    const ry = mood === 'focus' ? 5.2 : Math.max(1.2, 6.8 * blink)
    const rx = mood === 'focus' ? 6.2 : 5.8
    ctx.beginPath()
    ctx.ellipse(-21, 1, rx, ry, 0, 0, Math.PI * 2)
    ctx.ellipse(21, 1, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()
    if (mood === 'focus' && blink > 0.3) {
      // 专注小斜眉
      ctx.lineWidth = 3.2
      ctx.beginPath()
      ctx.moveTo(-29, -9)
      ctx.lineTo(-15, -6)
      ctx.moveTo(29, -9)
      ctx.lineTo(15, -6)
      ctx.stroke()
    }
  }

  // 小鼻子 + ω 嘴
  ctx.lineWidth = 3.3
  if (mood === 'nap') {
    ctx.beginPath()
    ctx.arc(0, 12, 3.6, 0, Math.PI * 2)
    ctx.fillStyle = skin.mouth
    ctx.fill()
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.arc(0, 6, 2.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-10, 10)
    ctx.quadraticCurveTo(-5, 17, 0, 10)
    ctx.quadraticCurveTo(5, 17, 10, 10)
    ctx.stroke()
  }

  ctx.restore()

  if (mood === 'nap') {
    const float = reduced ? 0 : Math.sin(time * 2.1) * 5
    ctx.save()
    ctx.fillStyle = skin.ink
    ctx.font = '800 13px system-ui, -apple-system, sans-serif'
    ctx.fillText('z', 50, -34 + float * 0.6)
    ctx.font = '800 18px system-ui, -apple-system, sans-serif'
    ctx.fillText('Z', 62, -50 + float)
    ctx.restore()
  } else if (mood === 'focus' && state.comboHeat > 0.55) {
    drawSweatDrops(ctx, skin, time, reduced, false)
  }
}

function drawDeskPaw(
  ctx: Ctx,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  skin: PuffSkin,
  halo: boolean,
  tap = 0,
) {
  const dx = tx - sx
  const dy = ty - sy
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len
  const half = 11 + tap * 1.8
  const cx = (sx + tx) * 0.5
  const cy = (sy + ty) * 0.5 - 3
  const aStart = Math.atan2(ny, nx)
  const aEnd = Math.atan2(-ny, -nx)
  // 屏幕坐标下 (+n) -> (+t) -> (-n) 为逆时针，保证圆掌端始终朝外包住掌尖。
  const sideEdge = new Path2D()
  sideEdge.moveTo(sx + nx * (half * 0.9), sy + ny * (half * 0.9))
  sideEdge.quadraticCurveTo(cx + nx * half, cy + ny * half, tx + nx * half, ty + ny * half)
  sideEdge.arc(tx, ty, half, aStart, aEnd, true)
  sideEdge.quadraticCurveTo(cx - nx * half, cy - ny * half, sx - nx * (half * 0.9), sy - ny * (half * 0.9))
  const paw = new Path2D(sideEdge)
  paw.closePath()
  if (halo) {
    ctx.save()
    ctx.strokeStyle = HALO
    ctx.lineWidth = INK_W + HALO_EXTRA - 1
    ctx.stroke(sideEdge)
    ctx.restore()
  }
  ctx.fillStyle = skin.body
  ctx.fill(paw)
  ctx.strokeStyle = skin.ink
  ctx.lineWidth = INK_W - 0.3
  ctx.stroke(sideEdge)

  // 两道小趾纹
  const ux = dx / len
  const uy = dy / len
  ctx.lineWidth = 2.6
  ctx.beginPath()
  for (const s of [-3.6, 3.6]) {
    const px = tx + ux * 3.2 + nx * s
    const py = ty + uy * 3.2 + ny * s
    ctx.moveTo(px, py)
    ctx.lineTo(px + ux * 4.8, py + uy * 4.8)
  }
  ctx.stroke()
}

function drawDoodleKeyboard(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  cols: number,
  rows: number,
  litCol: number,
  litRow: number,
  lit: boolean,
  skin: PuffSkin,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(0.05)
  const base = new Path2D()
  base.roundRect(-w / 2, -h / 2 + 6, w, h, 8)
  paintShape(ctx, base, skin.deskSide, skin.ink, 3.8)
  const top = new Path2D()
  top.roundRect(-w / 2, -h / 2, w, h - 2, 8)
  paintShape(ctx, top, skin.deskTop, skin.ink, 3.8)

  const padX = 7
  const padY = 6
  const gap = 3.2
  const kw = (w - padX * 2 - gap * (cols - 1)) / cols
  const kh = (h - padY * 2 - 2 - gap * (rows - 1)) / rows
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const kx = -w / 2 + padX + c * (kw + gap)
      const ky = -h / 2 + padY + r * (kh + gap)
      const active = lit && r === litRow && c === litCol
      const cap = new Path2D()
      cap.roundRect(kx, ky + (active ? 1.8 : 0), kw, kh, 2.8)
      paintShape(ctx, cap, active ? skin.keyAccent : skin.keyFill, skin.ink, 2)
    }
  }
  ctx.restore()
}

function drawDoodleMouse(ctx: Ctx, x: number, y: number, press: number, skin: PuffSkin) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-0.08)
  const body = new Path2D()
  body.roundRect(-17, -21 + press * 1.5, 34, 42, 16)
  paintShape(ctx, body, skin.keyFill, skin.ink, 3.8)
  if (press > 0.2) {
    ctx.save()
    ctx.clip(body)
    ctx.fillStyle = skin.keyAccent
    ctx.fillRect(-17, -21, 17, 22)
    ctx.restore()
  }
  ctx.strokeStyle = skin.ink
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, -20 + press * 1.5)
  ctx.lineTo(0, -1 + press * 1.5)
  ctx.moveTo(-15, -1 + press * 1.5)
  ctx.lineTo(15, -1 + press * 1.5)
  ctx.stroke()
  // 滚轮
  const wheel = new Path2D()
  wheel.roundRect(-3.2, -13 + press * 1.5, 6.4, 9.5, 3)
  paintShape(ctx, wheel, skin.deskSide, skin.ink, 2.2)
  ctx.restore()
}

function drawWoodDesk(ctx: Ctx, skin: PuffSkin) {
  ctx.save()
  ctx.translate(0, 48)
  ctx.rotate(0.03)
  const edge = new Path2D()
  edge.roundRect(-86, -6, 172, 34, 10)
  paintShape(ctx, edge, skin.deskSide, skin.ink, 4.2)
  const top = new Path2D()
  top.roundRect(-86, -12, 172, 26, 9)
  paintShape(ctx, top, skin.deskTop, skin.ink, 4.2)
  ctx.strokeStyle = skin.ink
  ctx.globalAlpha = 0.28
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(-64, -3)
  ctx.lineTo(-22, -3)
  ctx.moveTo(18, 2)
  ctx.lineTo(66, 2)
  ctx.stroke()
  ctx.restore()
}

export function drawPuff(ctx: Ctx, width: number, height: number, state: PuffPoseState) {
  const { skin, mode, desk, dark, reduced, time, wag, bounce, flipped, dragging, dragVx, move, moveT } = state
  const halo = dark
  const scale = Math.min(width / 236, height / 194)
  ctx.save()
  ctx.clearRect(0, 0, width, height)
  ctx.translate(width / 2, height / 2)
  ctx.scale(scale, scale)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const isFlop = move === 'flop' && !dragging
  const isScream = move === 'scream' && !dragging
  const isCheer = move === 'cheer' && !dragging
  const isNap = move === 'nap' && !dragging
  const isFullBody = mode === 'companion' || isFlop || isScream || isCheer || isNap

  const jitter =
    !reduced && (state.mood === 'scream' || move === 'frenzy')
      ? Math.sin(time * 52) * (isScream || isFlop ? 2.4 : 1.5)
      : 0
  const breathe = reduced ? 0 : Math.sin(time * (isNap ? 1.8 : 3.2)) * (isNap ? 0.032 : 0.018)
  const dragTilt = dragging ? Math.max(-0.18, Math.min(0.18, dragVx * 0.14)) : 0

  if (isFlop) {
    // 仰躺蹬腿：呼应原图经典发疯喜剧姿势
    const kick = reduced ? 0 : Math.sin(time * 22)
    ctx.translate(jitter, 12 + Math.abs(kick) * 2.5)
    ctx.rotate(-1.18 + (reduced ? 0 : Math.sin(time * 14) * 0.09))
    drawTail(ctx, 40, 44, 0.55 + kick * 0.25, skin, halo)
    drawBody(ctx, true, skin, halo)
    drawStandingArm(ctx, -1, 0.95, kick * 0.45, skin, halo, true)
    drawStandingArm(ctx, 1, 0.95, -kick * 0.45, skin, halo, true)
    ctx.translate(0, -18)
    drawHeadAndFace(ctx, { ...state, mood: 'scream' }, halo)
    drawMotionLines(ctx, -64, 58, -1, skin.ink)
    drawMotionLines(ctx, 64, 58, 1, skin.ink)
    ctx.restore()
    return
  }

  // 全身模式或大动作稍微上移，确保脚和耳朵不裁切。
  const baseY = isFullBody ? 10 : 8
  ctx.translate(jitter, baseY - bounce * 10)
  ctx.rotate(dragTilt)
  ctx.scale(1 - breathe * 0.5, 1 + breathe)

  if (isFullBody) {
    const cheerWave = isCheer && !reduced ? Math.sin(time * 14) * 0.35 : 0
    const screamWave = isScream && !reduced ? Math.sin(time * 24) * 0.26 : 0
    const idleSwing = reduced ? 0 : Math.sin(time * 2.4) * 0.06
    const raise = isCheer ? 0.98 : isScream ? 0.88 : isNap ? 0.08 : 0.14
    const showPads = isCheer || isScream
    if (isCheer && !reduced) ctx.translate(0, -Math.abs(Math.sin(moveT * Math.PI * 3)) * 10)

    drawTail(ctx, 40, 44, 0.45 + wag * 0.35, skin, halo)
    drawBody(ctx, true, skin, halo)
    drawStandingArm(ctx, -1, raise, cheerWave - screamWave - idleSwing, skin, halo, showPads)
    drawStandingArm(ctx, 1, raise, -cheerWave + screamWave + idleSwing, skin, halo, showPads)
    ctx.translate(0, -18)
    drawHeadAndFace(ctx, state, halo)
    if (isCheer || isScream) {
      drawMotionLines(ctx, -74, 34, -1, skin.ink)
      drawMotionLines(ctx, 74, 34, 1, skin.ink)
    }
    ctx.restore()
    return
  }

  // 桌面模式（pointer / typing）
  drawTail(ctx, 44, 34, 0.36 + wag * 0.32, skin, halo)
  drawBody(ctx, false, skin, halo)

  ctx.save()
  ctx.translate(0, -22 + (state.leftTap + state.rightTap) * 2.5)
  drawHeadAndFace(ctx, state, halo)
  ctx.restore()

  // 涂鸦桌面横线（略低于下巴，处于键鼠后方，避免穿过鼠标）
  ctx.save()
  ctx.strokeStyle = halo ? HALO : skin.ink
  ctx.lineWidth = halo ? 4.4 + 4 : 4.2
  ctx.beginPath()
  ctx.moveTo(-102, 42)
  ctx.lineTo(102, 47)
  ctx.stroke()
  if (halo) {
    ctx.strokeStyle = skin.ink
    ctx.lineWidth = 4.2
    ctx.stroke()
  }
  ctx.restore()

  if (mode === 'pointer' && desk === 'computer') {
    const dir = flipped ? -1 : 1
    const mx = dir * (-64 + state.mouseX * 14)
    const my = 60 + state.mouseY * 6
    const kx = dir * 24
    const ky = 60
    drawDoodleMouse(ctx, mx, my, state.mousePress, skin)
    drawDoodleKeyboard(ctx, kx, ky, 98, 42, 6, 3, state.keyLitCol, state.keyLitRow, state.keyLit, skin)
    // 鼠标手（从脸颊下缘自然斜伸压住鼠标）
    const mouseSide: -1 | 1 = flipped ? 1 : -1
    drawDeskPaw(ctx, mouseSide * 40, 14, mx, my - 10 + state.mousePress * 4, skin, halo, state.mousePress)
    // 键盘手（从另一侧自然落向键盘上缘）
    const keySide: -1 | 1 = flipped ? -1 : 1
    const keyTap = flipped ? state.leftTap : state.rightTap
    const targetX = kx + (state.keyLit ? (state.keyLitCol - 2.5) * 11 : keySide * 6)
    const targetY = 47 - (1 - keyTap) * 7 + (state.keyLit ? (state.keyLitRow - 1) * 4 : 0)
    drawDeskPaw(ctx, keySide * 40, 14, targetX, targetY, skin, halo, keyTap)
    if (keyTap > 0.35 || state.comboHeat > 0.5) drawMotionLines(ctx, targetX + keySide * 24, 30, keySide, skin.ink)
  } else {
    if (desk === 'computer') {
      drawDoodleKeyboard(ctx, 0, 60, 128, 44, 7, 3, state.keyLitCol, state.keyLitRow, state.keyLit, skin)
    } else {
      drawWoodDesk(ctx, skin)
    }
    const ly = 47 - (1 - state.leftTap) * 9
    const ry = 47 - (1 - state.rightTap) * 9
    drawDeskPaw(ctx, -40, 14, -32, ly, skin, halo, state.leftTap)
    drawDeskPaw(ctx, 40, 14, 32, ry, skin, halo, state.rightTap)
    if (state.leftTap > 0.4) drawMotionLines(ctx, -64, 28, -1, skin.ink)
    if (state.rightTap > 0.4) drawMotionLines(ctx, 64, 28, 1, skin.ink)
  }

  ctx.restore()
}

export function hitPuff(
  width: number,
  height: number,
  mode: StationMode,
  x: number,
  y: number,
): 'head' | 'body' | 'desk' | 'none' {
  const scale = Math.min(width / 236, height / 194)
  const fullBody = mode === 'companion'
  const lx = (x - width / 2) / scale
  const ly = (y - height / 2) / scale - (fullBody ? 10 : 8)
  if (!fullBody && ly > 36 && ly < 84 && Math.abs(lx) < 98) return 'desk'
  if (((lx / 66) ** 2 + ((ly + 24) / 52) ** 2) <= 1) return 'head'
  if (Math.abs(lx) < 58 && ly >= -6 && ly < (fullBody ? 76 : 46)) return 'body'
  return 'none'
}
