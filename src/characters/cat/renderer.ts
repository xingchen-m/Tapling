import type { MascotHit, DeskHitTest } from '../../engine/geometry'
import { temperament } from './options'
// 角色和道具共用绘制时的轮廓做画布命中检测。
import type { MascotSnapshot } from './brain'
import { catSkins } from './skins'
import { deskArms, hitDeskArms, paintDeskArms } from './anatomy/arms'
import { drawPastime, paperLift } from './actions/pastimes'
import {
  deskTargets,
  catDeskMatrix,
  inverseCatDeskMatrix,
  drawPlaySurface,
  CAT_DESK_Y,
  playPaw,
} from './anatomy/desk'
import { drawCatPaws, playPose, type PlayPose } from './anatomy/paws'
import { clipCat, drawCatFace, drawCatHead } from './anatomy/head'
import type { MascotVfx } from './effects'
import { capes, hats, neckwear } from './outfits/wardrobe'
import { getPalette } from '../../engine/render/palette'
import type { MascotAppearance } from '../../shared/types'

export interface RenderOptions {
  dark: boolean
  prepareHits?: boolean
  outfit?: MascotAppearance
  reducedMotion?: boolean
  time: number
  blink: number
  dragActive?: boolean
  dragVx?: number
  dragVy?: number
  follow?: boolean
  lookX?: number
  lookY?: number
}

function getTransform(width: number, height: number) {
  const cx = width * 0.5
  const cy = height * 0.54
  const scale = Math.min(width * 0.4, height * 0.46)
  return { cx, cy, scale }
}

function smooth(t: number) {
  const p = Math.max(0, Math.min(1, t))
  return p * p * (3 - 2 * p)
}

function deskPose(snap: MascotSnapshot, opts: RenderOptions, play: PlayPose) {
  const { mouse, activity } = snap
  const shy = snap.personality === 'shy'
  const aloof = snap.personality === 'aloof'
  const playful = !shy && !aloof && snap.personality !== 'laidBack'
  const following = (!!opts.lookX || !!opts.lookY) && !(aloof && activity?.kind === 'watch')
  const pose = {
    x: 0,
    y: aloof ? -0.022 : 0,
    tilt: 0,
    squash: aloof ? -0.025 : 0,
    lookX:
      opts.follow === false
        ? 0
        : following
          ? (opts.lookX ?? 0)
          : mouse.active
            ? mouse.nx * 0.65 - 0.2
            : play.x * 0.45,
    lookY:
      opts.follow === false
        ? 0
        : following
          ? (opts.lookY ?? 0)
          : mouse.active
            ? mouse.ny * 0.35 + 0.18
            : 0.25,
    leftEye: 1,
    rightEye: 1,
    hide: 0,
    aloof,
  }
  if (opts.dragActive) return pose
  if (!activity) {
    if (opts.reducedMotion) return pose
    const { spring, side, x, y } = play
    const impact = play.impact * temperament[snap.personality].strike
    pose.tilt += 0.042 * side + 0.05 * x
    pose.y += impact * 0.036 - spring * 0.026 + y * 0.024
    pose.squash += impact * 0.038
    if (shy) {
      // 连打时缩肩睁眼，前爪仍然完全服从实际键鼠。
      const tension = smooth((snap.comboHeat - 0.3) / 0.5)
      pose.y += tension * 0.049
      pose.squash += tension * 0.065
      pose.leftEye = pose.rightEye = 1 + tension * 0.15
      pose.hide = tension * 0.24
    }
    return pose
  }
  function glance(x: number, y: number, weight: number) {
    pose.lookX += (x - pose.lookX) * weight
    pose.lookY += (y - pose.lookY) * weight
  }
  function peek(hide: number, recoil: number, lean: number, tilt: number) {
    const amount = opts.reducedMotion ? 0.42 : 1
    pose.hide = hide * amount
    pose.x = (0.115 * lean - 0.095 * recoil) * amount
    pose.y = (0.114 * hide + 0.032 * recoil + 0.028 * lean) * amount
    pose.tilt = (tilt * 0.23 - 0.06 * recoil) * amount
    pose.squash = (0.116 * hide + 0.034 * recoil - 0.052 * lean) * amount
    pose.leftEye = 1 - 0.34 * hide
    pose.rightEye = 1 - 0.18 * hide + 0.12 * Math.abs(lean)
    pose.lookY -= 0.48 * hide
  }
  if (activity.kind === 'rhythm') {
    const { reach, left, right } = activity.frame
    const side = right - left
    const impact = (left + right) * (playful ? 1 : 0.72)
    glance(side * 0.78, 0.84, reach)
    if (aloof) return pose
    pose.x = side * 0.044
    pose.y = impact * 0.065 - reach * 0.024
    pose.tilt = side * 0.09
    pose.squash = impact * 0.057
  } else if (activity.kind === 'watch') {
    const { x, y, strength } = activity
    // 指针仍在角色上时淡出普通跟随，让专属动作接管头部。躲到桌沿后时耳朵不再跟着光标转。
    const reaction = Math.max(snap.cat.hide, snap.cat.left, snap.cat.right)
    const weight = smooth(strength) * (1 - smooth(reaction))
    glance(x * 1.5, y * 1.3, weight)
    if (aloof) return pose
    if (shy) {
      const lean = x * weight * (1 - activity.hide)
      peek(activity.hide, x * activity.hide, lean, lean)
    } else {
      // 眼睛可追到屏幕边缘。身体只在两前爪之间小幅移重心。
      const follow = snap.personality === 'laidBack' ? weight * 0.55 : weight
      const side = x * follow
      pose.x = side * 0.027
      pose.y = (y * 0.03 - 0.026) * follow
      pose.tilt = side * 0.105
    }
  }
  return pose
}

function resolvePaws(opts: RenderOptions, play: PlayPose) {
  function pose(side: number) {
    if (opts.dragActive)
      return {
        x: side < 0 ? -0.58 : 0.56,
        y: 0.41 + (opts.reducedMotion ? 0 : Math.sin(opts.time * 16) * 0.022 * -side),
        press: 0,

        roll: 0,
      }
    return playPaw(play, side)
  }
  return { left: pose(-1), right: pose(1) }
}
const head = { x: 0.04, y: -0.5 }
const neck = { x: 0.04, y: 0.1 }

export function renderMascotScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  snap: MascotSnapshot,
  vfx: MascotVfx,
  opts: RenderOptions,
): DeskHitTest {
  const pal = getPalette(opts.dark)
  const skin = catSkins[(opts.outfit?.skin ?? 'classic') as keyof typeof catSkins] ?? catSkins.classic
  const effects = opts.reducedMotion ? 'off' : (opts.outfit?.effects ?? 'full')
  const { cx, cy, scale } = getTransform(width, height)
  const time = opts.time
  const dragActive = !!opts.dragActive
  const dragVx = opts.dragVx ?? 0
  const dragVy = opts.dragVy ?? 0
  const play = playPose(snap, !!opts.reducedMotion)
  const pose = deskPose(snap, opts, play)
  const cat = snap.cat
  const atTable = !dragActive && !snap.pastime
  if (snap.gesture && !dragActive) {
    const { look, lift, blink } = snap.gesture
    pose.lookX = look
    pose.y -= 0.13 * lift
    pose.leftEye *= 1 - blink
    pose.rightEye *= 1 - blink
  }
  const slide = smooth(cat.hide / 0.41)
  // 低头与完全藏身分开，停在中间的探头帧应露出眼睛。
  pose.y += 0.18 * cat.hide + 0.255 * cat.hide ** 2 + 0.357 * cat.hide ** 5
  pose.x += slide * 0.215 + cat.sway * 0.061 * (1 - slide)
  pose.tilt += cat.sway * 0.098 * (1 - cat.hide) - 0.16 * cat.hide
  const cutoff = atTable ? CAT_DESK_Y : undefined
  // 待机逐渐转为慢呼吸，用真实闲置时长取相位，睡眠降帧后仍保持原来的呼吸周期。
  const rest =
    !snap.activity && (snap.expression === 'drowsy' || snap.expression === 'sleep') && !dragActive
      ? smooth((snap.idleSeconds - 45) / 45)
      : 0
  const inhale = Math.sin((snap.idleSeconds - 45) * 1.76)
  const idle = Math.sin(time * temperament[snap.personality].breath) * (1 - rest) * (pose.aloof ? 0.38 : 1)
  const breath = opts.reducedMotion ? 0 : idle * 0.02 + rest * inhale * 0.043
  pose.tilt -= rest * 0.054
  pose.y += rest * 0.11
  // 减少动态时由工位逻辑停掉自主活动，主动点播仍要看得到道具。
  const pastime = dragActive ? undefined : snap.pastime
  if (pastime) {
    const { kind, amount, progress } = pastime
    const lift = kind === 'draw' ? paperLift(progress) : 0
    pose.lookY = 0.85 * amount * (1 - lift)
    pose.lookX = Math.sin(progress * Math.PI * 6) * amount * (1 - lift) * 0.6
    pose.y += (kind === 'read' || kind === 'drink' ? -0.018 : 0.045 - 0.14 * lift) * amount
  }
  // 趴姿的脸靠近桌沿，头部随桌面倾斜。为领饰和睡眠动作留出空间。
  if (atTable) {
    pose.y += (opts.outfit?.scarf !== 'none' || opts.outfit?.cape !== 'none' ? 0.085 : 0.185) - rest * 0.1
    pose.y -= 0.12 * Math.sin(Math.PI * cat.hide)
    pose.tilt = 0.155 + pose.tilt * 0.55
    pose.x += 0.04
  }
  const squash = snap.squash * 0.16 + pose.squash
  const bounceY = opts.reducedMotion ? rest * 0.045 : idle * 0.016 + rest * (0.045 - inhale * 0.027)
  // 轻流苏先摆，围巾和厚披风依次跟进。弹簧只驱动末端，佩戴点始终贴合本帧头肩。
  const motion = pose.y + bounceY - rest * 0.045
  const swing = -pose.tilt + Math.max(-0.5, Math.min(0.5, dragVx * 0.3))
  const outfit = opts.outfit
  const hatItem = outfit && outfit.hat !== 'none' ? hats[outfit.hat] : undefined
  const neckItem = outfit && outfit.scarf !== 'none' ? neckwear[outfit.scarf] : undefined
  const capeItem = outfit && outfit.cape !== 'none' ? capes[outfit.cape] : undefined
  const hat = hatItem
    ? {
        draw: hatItem.draw,
        x: head.x,
        y: head.y + bounceY + 0.15,
        radius: hatItem.radius,
        tilt: -0.06,
        swing: 0,
        secondary: 0,
      }
    : null
  if (hat && !opts.reducedMotion) {
    Object.assign(hat, vfx.headwear.sample(time, swing + motion * 2.4 + dragVy * 0.35))
  } else vfx.headwear.reset()
  // 躲闪时用前爪把领口提到眼下。围巾、披风和对外暴露的挂点始终共用一个高度。
  const collarY = neck.y + bounceY - pose.hide * 0.14 + 0.059
  const scarf = neckItem
    ? { draw: neckItem.draw, x: neck.x, y: collarY, radius: 0.526, depth: 0.49, tilt: 0, tailY: -32 }
    : null
  if (scarf && !opts.reducedMotion) {
    const lift = swing + dragVy * 0.4 + motion * 2.8
    scarf.tailY -= 34 * vfx.scarf.sample(time, lift)
  } else vfx.scarf.reset()
  const cape = capeItem
    ? {
        draw: capeItem.draw,
        x: neck.x,
        y: collarY + (scarf ? 0.056 : 0),
        radius: 0.52,
        depth: 0.46,
        tilt: 0,
        flutter: 0,
        thrust: effects === 'off' ? 0 : snap.pressure * (effects === 'full' ? 1 : 0.4),
      }
    : null
  if (cape && !opts.reducedMotion) {
    cape.flutter = vfx.cape.sample(time * 0.74, swing * 0.58 + dragVy * 0.28 + motion * 3.2)
  } else vfx.cape.reset()
  const paws = atTable ? undefined : resolvePaws(opts, play)
  const viewport = ctx.getTransform()
  ctx.save()
  ctx.clearRect(0, 0, width, height)
  ctx.translate(cx, cy)
  ctx.scale(scale, scale)

  // 拖拽时桌面和身体一起倾斜。
  if (dragActive) {
    ctx.rotate(Math.max(-0.14, Math.min(0.14, dragVx * 0.12)))
    ctx.translate(0, Math.max(-0.04, Math.min(0.04, dragVy * 0.03)))
  }

  const desk = ctx.getTransform()
  const phase = opts.reducedMotion ? 0 : time
  // 躯干与脸部
  ctx.save()
  if (cutoff !== undefined) clipCat(ctx, desk, cutoff)
  ctx.translate(pose.x, pose.y)
  ctx.rotate(pose.tilt)
  ctx.scale(1 + squash - breath * 0.5, 1 - squash * 0.75 + breath)
  const posture = ctx.getTransform()
  const inverseDesk = desk.inverse()
  const shoulders = inverseDesk.multiply(posture)

  if (cape) cape.draw(ctx, cape, 'back')
  if (hat) hat.draw(ctx, hat, 'back')
  if (scarf) scarf.draw(ctx, scarf, 'back')
  const body = drawCatHead(ctx, bounceY, !!hat, atTable, skin)
  if (hat) hat.draw(ctx, hat, 'front')
  ctx.translate(0, bounceY)
  const expression = dragActive ? 'wide' : snap.expression
  drawCatFace(
    ctx,
    pose,
    expression,
    opts.blink,
    !!(cape || scarf),
    phase,
    atTable,
    skin,
    outfit?.face ?? 'none',
  )
  ctx.restore()

  ctx.save()
  const away = pastime?.amount ?? 0
  ctx.globalAlpha *= 1 - away
  const shift = 0.07 * away
  ctx.translate(0, shift)
  const toy = drawPlaySurface(ctx, play, opts.dark, outfit?.desk ?? 'wood')
  ctx.restore()
  // 先把握笔、捧杯等落点混入本帧爪位，再生成前肢曲线。绘制、碰撞检测和挂点共用它们。
  const props = pastime && paws && drawPastime(ctx, pastime, paws)
  const arms = paws && deskArms(paws, shoulders, bounceY, cat, !!(cape || scarf))
  const objects = away >= 0.5 ? props : undefined
  const front = away === 0 ? toy : new Path2D()
  if (objects) {
    for (const shape of objects) front.addPath(shape)
  } else if (away > 0) {
    front.addPath(toy, new DOMMatrix().translateSelf(0, shift))
  }
  ctx.save()
  const armCutoff = cutoff !== undefined && cat.hide ? cutoff - 0.017 : undefined
  if (armCutoff !== undefined) clipCat(ctx, desk, armCutoff)
  // 领口顺着肩根垂在书页和画纸上。举杯时杯子与双爪要一起越过衣领。
  function drawCollar() {
    ctx.save()
    if (cutoff !== undefined) clipCat(ctx, desk, cutoff)
    const exclude = (shape: Path2D, transform?: DOMMatrix) => {
      const outside = new Path2D()
      outside.rect(-2, -2, 4, 4)
      outside.addPath(shape, transform)
      ctx.clip(outside, 'evenodd')
    }
    if (objects && pastime?.kind === 'drink') {
      for (const shape of objects) exclude(shape)
    } else if (!objects) {
      exclude(front)
    }
    ctx.setTransform(posture)
    if (cape) cape.draw(ctx, cape, 'front')
    if (scarf) scarf.draw(ctx, scarf, 'front')
    ctx.restore()
  }
  let tablePaws: ReturnType<typeof drawCatPaws> | undefined
  if (atTable) {
    if (cape || scarf) drawCollar()
    tablePaws = drawCatPaws(ctx, {
      surface: catDeskMatrix(),
      inverseSurface: inverseCatDeskMatrix(),
      edge: CAT_DESK_Y,
      targets: deskTargets,
      torso: shoulders.translate(0, bounceY),
      hat: !!hat,
      pose: cat,
      skin,
      resting: !!snap.gesture || rest > 0.5,
      play,
      showTicks: effects !== 'off',
    })
  } else if (arms) {
    paintDeskArms(ctx, arms, pal, scale, front, skin, cape || scarf ? drawCollar : undefined)
  }
  ctx.restore()

  if (effects !== 'off') vfx.renderFront(ctx, pal, opts.dark, opts.outfit?.ink ?? 'classic')
  ctx.restore()

  // 命中检测沿用最后一次绘制的形状与变换。镜像、呼吸、桌沿倾斜或屏幕缩放
  // 都不需要再维护一套近似区域。坐标在局部空间检测，排除阴影、粒子。
  function transformPaw(fill: Path2D) {
    const hit = new Path2D()
    hit.addPath(fill, catDeskMatrix())
    return hit
  }
  let pawHits = opts.prepareHits ? tablePaws?.map(transformPaw) : undefined
  let inversePosture = opts.prepareHits ? posture.inverse() : undefined
  const hitTest = (x: number, y: number): MascotHit => {
    const point = viewport.transformPoint({ x, y })
    const { x: nx, y: ny } = inverseDesk.transformPoint(point)
    ctx.save()
    ctx.resetTransform()
    try {
      if (objects && ctx.isPointInPath(front, nx, ny)) return { zone: 'body', nx, ny }
      if (!objects && ctx.isPointInPath(front, nx, ny)) return { zone: 'play', nx, ny }
      if (armCutoff === undefined || ny <= armCutoff) {
        if (tablePaws && !pawHits) pawHits = tablePaws.map(transformPaw)
        if (
          pawHits
            ? pawHits.some((p) => ctx.isPointInPath(p, nx, ny))
            : arms && hitDeskArms(ctx, arms, nx, ny)
        )
          return { zone: !objects ? 'play' : 'body', nx, ny }
      }
      if (cutoff !== undefined && ny > cutoff) return { zone: 'none', nx, ny }
      const local = (inversePosture ??= posture.inverse()).transformPoint(point)
      if (ctx.isPointInPath(body, local.x, local.y)) return { zone: local.y < 0.21 ? 'head' : 'body', nx, ny }
      return { zone: 'none', nx, ny }
    } finally {
      ctx.restore()
    }
  }

  return hitTest
}
