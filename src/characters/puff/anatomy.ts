import type { DesktopFrame } from '../../engine/input/desktop'
import type { MascotHat } from '../../shared/model'
import type { Side } from './behavior'
import { deskEdge, drawDesk, drawKeyHint } from './desk'
import { fill, oval, path, rim, shape, stageScale, stroke, type Ctx, type PuffHits } from './drawing'
import { drawHead } from './face'
import { hindTarget, mix, type PuffPose } from './pose'
import type { PuffSkin } from './skins'

function tail(ctx: Ctx, p: PuffPose, skin: PuffSkin, dark: boolean, hits?: PuffHits) {
  ctx.save()
  const sitting = p.foot === 0
  ctx.translate(mix(36, sitting ? 48 : 37, p.roll), mix(29, sitting ? 32 : 26, p.roll))
  ctx.rotate(0.08 + p.tail * (1 - p.roll * 0.7) + p.roll * (sitting ? 1.06 : -0.43))
  const plume = path('M-2 7C3 -6 18 -8 23 -21Q26 -33 22 -43Q31 -44 35 -35Q44 -47 49 -35Q54 -38 58 -28C65 -6 34 16 6 16Z')
  if (dark) rim(ctx, plume, 4.3)
  fill(ctx, plume, skin.fur)
  ctx.save()
  ctx.clip(plume)
  if (skin.pattern === 'tabby') {
    fill(ctx, 'M13 -16Q33 -14 35 10L42 8Q41 -12 24 -23ZM25 -29Q45 -25 56 -2L60 -8Q50 -31 27 -37Z', skin.stripe)
  } else {
    fill(ctx, 'M20 -29L32 -23L37 -28L47 -19L51 -25L62 -18L66 -56H16Z', skin.pattern === 'tuxedo' ? '#fff6e5' : '#fff4df')
  }
  ctx.restore()
  stroke(ctx, plume, skin.ink, 4.3)
  hits?.mark('tail', plume, true)
  ctx.restore()
}

function torso(ctx: Ctx, p: PuffPose, skin: PuffSkin, dark: boolean, hits?: PuffHits) {
  ctx.save()
  ctx.translate(p.bodyX, p.bodyY)
  ctx.rotate(p.bodyAngle)
  ctx.scale(1 - p.roll * 0.1, 1 + p.roll * 0.25)
  const belly = shape(ctx, 'M-37 -30C-54 -8 -60 32 -39 44Q-16 56 18 51C55 48 62 20 39 -30Z',
    skin.body, skin.ink, 4.5, dark)
  if (skin.pattern !== 'blaze')
    fill(ctx, 'M-19 -18Q-39 17 -24 34Q-5 52 24 35Q38 20 20 -20Z', '#fff9eb')
  hits?.mark('body', belly, true)
  ctx.restore()
}

function pads(ctx: Ctx, color: string) {
  oval(ctx, 0, -2.5, 6.2, 4.8, color)
  for (const i of [-1, 0, 1]) oval(ctx, i * 6, 6 - Math.abs(i) * 1.8, 2.2, 2.5, color, -i * 0.24)
}

// 前后肢都从各自的肩/髋指向接触点，圆掌落在局部坐标的末端。翻面才露出肉垫。
function limb(ctx: Ctx, a: PuffPose['left'], s: Side, hind: boolean, skin: PuffSkin, dark: boolean, hits?: PuffHits) {
  const dx = a.x - a.sx, dy = a.y - a.sy
  const length = Math.max(4, Math.hypot(dx, dy))
  const w = (hind ? 14 : 11.5) + a.press * 1.6 + a.pad * 2
  const elbow = s * Math.min(9, length * 0.16)
  ctx.save()
  ctx.translate(a.sx, a.sy)
  ctx.rotate(Math.atan2(-dx, dy))
  const outline = new Path2D()
  outline.moveTo(-w * 0.75, 0)
  outline.quadraticCurveTo(-w + elbow, length * 0.43, -w, length)
  outline.arc(0, length, w, Math.PI, 0, true)
  outline.quadraticCurveTo(w + elbow, length * 0.38, w * 0.75, 0)
  if (dark) rim(ctx, outline, 4.1)
  fill(ctx, outline, skin.body)
  ctx.save()
  ctx.clip(outline)
  ctx.translate(0, length)
  if (skin.pattern !== 'blaze') {
    fill(ctx, 'M-25 -14Q-9 -8 -3 -14Q6 -9 19 -16L22 22H-25Z', '#fffaf1')
  }
  fill(ctx, 'M-23 4Q0 15 24 3V21H-23Z', skin.pattern === 'blaze' ? skin.shade : '#efdeca')
  if (a.pad >= 0.45) pads(ctx, skin.pad)
  else stroke(ctx, 'M-3.8 5L-4 10M3.8 5L4 10', skin.ink, 2.45)
  ctx.restore()
  stroke(ctx, outline, skin.ink, 4.1)
  hits?.mark(hind ? 'body' : s < 0 ? 'left' : 'right', outline, hind)
  ctx.restore()
}

function legs(ctx: Ctx, p: PuffPose, skin: PuffSkin, dark: boolean, hits?: PuffHits) {
  for (const s of [-1, 1] as const) {
    limb(ctx, hindTarget(p, s), s, true, skin, dark, hits)
  }
}

// 同一条绒布鱼用在怀里、桌沿和侧躺姿势里。头、背鳍和鱼尾共用同一局部坐标系。
function fish(ctx: Ctx, p: PuffPose, dark: boolean, hits?: PuffHits) {
  const ink = '#253d4b'
  ctx.save()
  ctx.translate(p.fishX, p.fishY)
  ctx.rotate(p.fishAngle)
  const size = 0.72 + p.fish * 0.28
  ctx.scale(size, size * (1 - Math.abs(p.kick) * 0.07 - (p.left.press + p.right.press) * 0.035))
  const fin = shape(ctx, 'M-16 -14Q-8 -36 6 -18L15 -13Z', '#ff9d58', ink, 3.3, dark)
  const end = shape(ctx, 'M27 -3Q49 -27 60 -19Q64 -10 55 -2Q68 11 61 19Q43 20 27 4Z',
    '#62bfcc', ink, 3.7, dark)
  stroke(ctx, 'M43 -2L51 -8M43 2L52 7', '#217c92', 2.5)
  const toy = path('M-54 -2C-53 -26 -15 -29 12 -19Q27 -14 40 -3Q42 2 36 7C12 26 -32 31 -48 13Q-55 7 -54 -2Z')
  if (dark) rim(ctx, toy, 3.8)
  fill(ctx, toy, '#65ced8')
  ctx.save()
  ctx.clip(toy)
  fill(ctx, 'M-61 -4Q-24 18 45 0L37 36H-67Z', '#ffefc8')
  fill(ctx, 'M-8 -27L-8 -11Q-7 -6 -3 -10L3 -27M6 -23L8 -9Q10 -5 13 -10L17 -20M20 -16L23 -7Q28 -4 28 -12Z', '#27859a')
  stroke(ctx, 'M-21 -17Q-12 -4 -21 14', '#27859a', 2.7)
  ctx.restore()
  stroke(ctx, toy, ink, 3.8)
  oval(ctx, -38, -5, 3.25, 3.6, ink)
  oval(ctx, -32, 2, 4.2, 2.6, '#ff9476')
  stroke(ctx, 'M-49 3Q-44 8 -40 3M-6 10L-5 14M2 9L3 13M10 8L11 11', ink, 2.2)
  shape(ctx, 'M-10 -2Q-4 9 9 2Q4 -5 -10 -2Z', '#ffac5f', ink, 2.4)
  hits?.mark('fish', fin, true)
  hits?.mark('fish', end, true)
  hits?.mark('fish', toy, true)
  ctx.restore()
}

function accents(ctx: Ctx, p: PuffPose, skin: PuffSkin) {
  if (p.reduced) return
  if (p.expression === 'panic' || p.heat > 0.55 || p.cool > 0.25) {
    for (const s of [-1, 1]) {
      ctx.save()
      ctx.translate(p.headX + s * 72, p.headY - 35 + Math.sin(p.time * 17 + s) * 3)
      ctx.rotate(s * 0.65)
      const r = p.expression === 'panic' ? 1 : 0.72
      ctx.scale(r, r)
      shape(ctx, 'M0 -10Q11 2 5 8Q0 13 -5 8Q-11 3 0 -10Z', '#53adfa', '#1f68bf', 2.6)
      oval(ctx, -2, 3, 1.5, 2.6, 'white')
      ctx.restore()
    }
  } else if (p.love > 0.1 || p.hug > 0.5) {
    ctx.save()
    ctx.translate(p.headX + 68, p.headY - 33 - p.progress * 25)
    ctx.globalAlpha *= Math.max(p.love, p.hug)
    shape(ctx, 'M0 10C-24 -5 -7 -16 0 -7C7 -16 24 -5 0 10Z', '#ff7791', '#a33950', 2.3)
    ctx.restore()
  } else if (p.expression === 'sleep') {
    ctx.save()
    ctx.translate(65, p.headY - 44 + Math.sin(p.time * 2) * 2)
    stroke(ctx, 'M0 0H9L0 11H10M13 -17H27L13 -2H28', skin.pattern === 'tuxedo' ? '#aa92da' : skin.ink, 3.7)
    ctx.restore()
  }
  if (p.roll > 0.5 || p.palm > 0.55 || p.panic > 0.5) {
    ctx.save()
    ctx.translate(p.roll > 0.5 ? 98 : 92, p.roll > 0.5 ? p.foot - 21 : -22)
    stroke(ctx, 'M0 -11Q8 0 0 11M9 -7Q16 0 9 7', skin.ink, 3)
    ctx.restore()
  }
}

function clipAtDesk(ctx: Ctx) {
  ctx.beginPath()
  ctx.rect(-122, -110, 244, 110 + deskEdge)
  ctx.clip()
}

export function drawPuff(
  ctx: Ctx, width: number, height: number, p: PuffPose, board: DesktopFrame, companion: boolean,
  skin: PuffSkin, hat: MascotHat, dark: boolean, hits?: PuffHits,
) {
  ctx.clearRect(0, 0, width, height)
  ctx.save()
  const scale = stageScale(width, height)
  hits?.begin(ctx, companion ? Infinity : height / 2 + deskEdge * scale)
  ctx.translate(width / 2, height / 2)
  ctx.scale(scale, scale)
  ctx.lineCap = ctx.lineJoin = 'round'
  if (companion) oval(ctx, 0, 80, 72, 6.2, 'rgba(67, 41, 35, 0.12)')
  ctx.save()
  if (!companion) clipAtDesk(ctx)
  tail(ctx, p, skin, dark, hits)
  torso(ctx, p, skin, dark, hits)
  if (companion || p.roll > 0.01) legs(ctx, p, skin, dark, hits)
  ctx.restore()
  // 放松时下巴覆盖肩根。抱鱼或翻掌时前爪才从脸前经过。
  const leftFront = p.fish > 0.01 || p.left.pad > 0.1
  const rightFront = p.fish > 0.01 || p.right.pad > 0.1
  if (!companion) drawDesk(ctx, board, skin, dark, hits)
  if (!leftFront) limb(ctx, p.left, -1, false, skin, dark, hits)
  if (!rightFront) limb(ctx, p.right, 1, false, skin, dark, hits)
  drawHead(ctx, p, skin, hat, dark, hits)
  if (p.fish > 0.01) {
    ctx.save()
    if (!companion) clipAtDesk(ctx)
    fish(ctx, p, dark, hits)
    ctx.restore()
  }
  if (leftFront) limb(ctx, p.left, -1, false, skin, dark, hits)
  if (rightFront) limb(ctx, p.right, 1, false, skin, dark, hits)
  if (!companion && !p.reduced) drawKeyHint(ctx, board, skin)
  accents(ctx, p, skin)
  ctx.restore()
}
