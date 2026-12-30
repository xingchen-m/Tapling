import { catSkins, type CatSkin } from '../skins'
import type { Palette } from '../../../engine/render/palette'
import type { Point } from '../../../shared/types'
import type { MascotSnapshot } from '../brain'
import { bareCheek, cappedCheek, rightCheek } from './cheeks'
import { fillLimb, limbCoat, tintPaw, type LimbCoat } from './coat'

import type { Moment } from '../actions/moments'

type Paw = Point & { press: number; keyboard?: boolean; grip?: MascotSnapshot['pastime'] }
export type DeskPaws = { left: Paw; right: Paw }

function ease(value: number) {
  const p = Math.max(0, Math.min(1, value))
  return p * p * (3 - 2 * p)
}

function mix(a: number, b: number, weight: number) {
  return a + (b - a) * weight
}

// 三幅关键姿势共用同一组节点，每段都按「外肩、外腕、趾尖、内腕、胸口」排列。
// 抬掌从侧面翻向观众。掌心、趾纹和命中跟随同一组坐标，不根据爪子高低翻转弧线。
type Contour = [Point, Point, Point, Point, Point, Point, Point, Point, Point, Point, Point, Point, Point]
type Frame = { path: Contour; palm: Point; angle: number }
type Torso = { pose: DOMMatrix; bounce: number; hat: boolean; hide: number; sway: number }

function point(x: number, y: number) {
  return { x, y }
}

function blend(frame: Frame, next: Frame, t: number) {
  function move(a: Point, b: Point) {
    a.x = mix(a.x, b.x, t)
    a.y = mix(a.y, b.y, t)
  }
  for (let i = 0; i < frame.path.length; i++) move(frame.path[i], next.path[i])
  move(frame.palm, next.palm)
  frame.angle = mix(frame.angle, next.angle, t)
}

// 掌心由键鼠或道具决定。用肩到掌心的中轴确定腕口方向，近肩时给肘部
// 留出弯曲余量，避免手掌经过肩线时切线突然反转。
function restFrame(body: Torso, side: number, palm: Point, rx: number, ry: number): Frame {
  const { pose, bounce, hide, hat } = body
  const { a, b, c, d, e, f } = pose
  const project = (x: number, y: number) => point(a * x + c * (y + bounce) + e, b * x + d * (y + bounce) + f)
  const center = project(0.04 + side * 0.515, 0.225)
  const dx = palm.x - center.x
  const dy = palm.y - center.y
  const drop = Math.max(0, dy)
  const inward = Math.max(0, -dx * side)
  const angle = Math.atan2(-dx, Math.sqrt(drop * drop + 0.27 * 0.27)) * (1 - 0.22 * ease(inward / 0.35))
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const local = (x: number, y: number) => point(palm.x + x * cos - y * sin, palm.y + x * sin + y * cos)
  const r = side * rx
  const outside = local(r, 0)
  const inside = local(-r, 0)

  // 平伸时沿颊侧上移肩根，给外臂留出从身体切线转向腕口的距离。
  const gap = 0.12 + 0.06 * ease(Math.abs(dx) / 0.45)
  const target = Math.min(0.22 + hide, outside.y - gap, palm.y - 0.11)
  const cheek = side > 0 ? rightCheek : hat ? cappedCheek : bareCheek
  const { x, y, slope } = cheek.sample(0.225 + (target - center.y) / d)
  const outer = project(x, y)
  const chest = project(0.04 + side * 0.372, 0.281)
  // 躲到桌下时头比爪子下沉得快，限制内臂向上回收的距离，避免越过外肩。
  chest.y = Math.min(0.305 + hide, chest.y, Math.max(palm.y - 0.075, outer.y + 0.04))
  // 在中轴末端沿法线各偏移半个掌宽，并按各自方向投影限制控制柄长度，避免折角与倒钩。
  const outerChord = Math.hypot(outer.x - outside.x, outer.y - outside.y)
  const innerChord = Math.hypot(chest.x - inside.x, chest.y - inside.y)
  const outerProj = (outer.x - outside.x) * sin - (outer.y - outside.y) * cos
  const innerProj = (chest.x - inside.x) * sin - (chest.y - inside.y) * cos
  const outerHandle = Math.max(0.022, Math.min(0.26, outerChord * 0.36, Math.max(0.022, outerProj * 0.62)))
  const innerCeiling = cos > 0.1 ? (inside.y - (Math.min(chest.y, inside.y) - 0.045)) / cos : 0.26
  const innerHandle = Math.max(
    0.022,
    Math.min(0.26, innerChord * 0.36, Math.max(0.022, innerProj * 0.62), Math.max(0.022, innerCeiling)),
  )
  const outerWrist = local(r, -outerHandle)
  const innerWrist = local(-r, -innerHandle)
  const shoulderSpan = Math.min(outside.y - outer.y, Math.max(0.04, outerWrist.y - outer.y))
  const shoulder = Math.max(0.022, Math.min(0.15, shoulderSpan * 0.58))
  const start = point(outer.x + (a * slope + c) * shoulder, outer.y + (b * slope + d) * shoulder)
  const inner = point(mix(chest.x, innerWrist.x, 0.48), mix(chest.y, Math.max(chest.y - 0.01, innerWrist.y), 0.48))
  const k = 0.552285
  return {
    path: [
      outer,
      start,
      outerWrist,
      outside,
      local(r, k * ry),
      local(k * r, ry),
      local(0, ry),
      local(-k * r, ry),
      local(-r, k * ry),
      inside,
      innerWrist,
      inner,
      chest,
    ],
    palm,
    angle,
  }
}

function waveFrame(body: Torso, side: number, high: boolean): Frame {
  const { pose, bounce, sway } = body
  const dx = sway * (side < 0 ? 0.078 : 0.047)
  const dy = sway * side * 0.038
  const { a, b, c, d, e, f } = pose
  function at(x: number, y: number, amount = 1) {
    x += dx * amount
    y += bounce + dy * amount
    return point(a * x + c * y + e, b * x + d * y + f)
  }
  const angle = Math.atan2(b, a)
  if (!high) {
    const mid = (x: number, y: number, amount?: number) => at(0.05 + side * x, y, amount)
    return {
      path: [
        mid(0.576, 0.194, 0),
        mid(0.656, 0.158, 0.35),
        mid(0.69, 0.131),
        mid(0.769, 0.132),
        mid(0.872, 0.133),
        mid(0.94, 0.207),
        mid(0.936, 0.306),
        mid(0.931, 0.404),
        mid(0.854, 0.469),
        mid(0.745, 0.461),
        mid(0.673, 0.456),
        mid(0.614, 0.386, 0.25),
        mid(0.545, 0.378, 0),
      ],
      palm: mid(0.764, 0.313),
      angle: angle - 0.18,
    }
  }
  return {
    path:
      side < 0
        ? [
            at(-0.46, 0.224, 0),
            at(-0.518, 0.179, 0.45),
            at(-0.52, 0.076),
            at(-0.571, -0.005),
            at(-0.627, -0.094),
            at(-0.72, -0.142),
            at(-0.806, -0.083),
            at(-0.901, -0.018),
            at(-0.876, 0.108),
            at(-0.823, 0.196),
            at(-0.756, 0.307),
            at(-0.686, 0.389, 0.2),
            at(-0.52, 0.39, 0),
          ]
        : [
            at(0.394, 0.266, 0),
            at(0.405, 0.174, 0.45),
            at(0.333, 0.095),
            at(0.357, 0),
            at(0.381, -0.095),
            at(0.464, -0.146),
            at(0.553, -0.117),
            at(0.65, -0.085),
            at(0.699, -0.006),
            at(0.743, 0.112),
            at(0.809, 0.289),
            at(0.748, 0.372, 0.25),
            at(0.597, 0.391, 0),
          ],
    palm: side < 0 ? at(-0.704, 0.107) : at(0.535, 0.081),
    angle: angle - 0.37,
  }
}

// 远端键位和挥爪的腕口方向可能相反，直接混合两条轮廓会把掌宽压到零。
// 先按原节奏移动掌心，接近翻掌位置后才在同一掌心上切换轮廓。
function liftFrame(body: Torso, side: number, palm: Point, rx: number, ry: number, lift: number) {
  const mid = waveFrame(body, side, false)
  if (lift >= 0.5) {
    blend(mid, waveFrame(body, side, true), ease(lift * 2 - 1))
    return mid
  }
  const t = ease(lift * 2)
  palm.x = mix(palm.x, mid.palm.x, t)
  palm.y = mix(palm.y, mid.palm.y, t)
  const frame = restFrame(body, side, palm, rx, ry)
  const dx = palm.x - mid.palm.x
  const dy = palm.y - mid.palm.y
  const turn = t * ease(1 - Math.hypot(dx, dy) / (2 * rx))
  if (turn === 0) return frame
  for (let i = 2; i <= 10; i++) {
    mid.path[i].x += dx
    mid.path[i].y += dy
  }
  mid.palm = palm
  blend(frame, mid, turn)
  return frame
}

// 插值后的前臂沿掌端切线入腕，保留控制柄长度。
function alignWrist(control: Point, wrist: Point, tip: Point) {
  const dx = wrist.x - tip.x
  const dy = wrist.y - tip.y
  const k = Math.hypot(control.x - wrist.x, control.y - wrist.y) / Math.max(0.001, Math.hypot(dx, dy))
  control.x = wrist.x + dx * k
  control.y = wrist.y + dy * k
}

const shoulderInset = 0.052
const maxOverlap = 0.028

function shapeArm(body: Torso, paw: Paw, side: number, raise: number, moment?: Moment) {
  const free = 1 - (paw.grip?.amount ?? 0)
  const rx = 0.153 + 0.012 * paw.press
  const ry = 0.131 - 0.014 * paw.press
  // 道具退场时逐渐收回手腕。
  paw.y -= free * ry * 0.78 * ease((paw.y - 0.56) / 0.18)
  const lift = raise * (1 - body.hide)
  const palm = point(paw.x, paw.y + 0.009 - 0.024 * paw.press + body.hide * 0.58)
  let frame: Frame
  if (lift > 0) {
    const origin = moment?.reach ? { ...palm } : undefined
    frame = liftFrame(body, side, palm, rx, ry, lift)
    // Move the wrist and paw together, leaving both shoulder anchors in place.
    if (origin && moment?.reach) {
      // The wave's intermediate wrist points outwards. Follow one arc instead
      // of detouring to that pose before reaching the forehead.
      const w = moment.reach
      const { a, b, c, d, e, f } = body.pose
      const arc = Math.sin(w * Math.PI)
      const dx = mix(origin.x, a * moment.x + c * (moment.y + body.bounce) + e, w) + .21 * arc - frame.palm.x
      const dy = mix(origin.y, b * moment.x + d * (moment.y + body.bounce) + f, w) - .045 * arc - frame.palm.y
      for (let i = 1; i < 12; i++) {
        const k = i === 1 || i === 11 ? .32 : 1
        frame.path[i].x += dx * k
        frame.path[i].y += dy * k
      }
      frame.palm.x += dx
      frame.palm.y += dy
    }
    const p = frame.path
    alignWrist(p[2], p[3], p[4])
    alignWrist(p[10], p[9], p[8])
    paw.x = frame.palm.x
    paw.y = frame.palm.y
  } else {
    frame = restFrame(body, side, palm, rx, ry)
  }
  const path = frame.path
  const edge = new Path2D()
  edge.moveTo(path[0].x, path[0].y)
  for (let i = 1; i < path.length; i += 3) {
    const a = path[i]
    const b = path[i + 1]
    const c = path[i + 2]
    edge.bezierCurveTo(a.x, a.y, b.x, b.y, c.x, c.y)
  }
  // 填色越过肩根并伸入身体，描边留开口。即使肩膀压到键盘后侧，也不会透出键盘上沿。
  const arm = new Path2D(edge)
  const start = path[0]
  const end = path[12]
  const overlap = (1 - ease(lift * 2)) * maxOverlap
  arm.bezierCurveTo(end.x, end.y - overlap, start.x - side * shoulderInset, start.y - overlap, start.x, start.y)
  return {
    arm,
    edge,
    palm: frame.palm,
    cx: (start.x + end.x) * 0.5,
    cy: (start.y + end.y) * 0.5,
    angle: frame.angle,
    rx,
    ry,
    lift,
    path,
  }
}

type Limb = ReturnType<typeof shapeArm>

export function deskArms(
  paws: DeskPaws,
  shoulders: DOMMatrix,
  bounce: number,
  cat?: MascotSnapshot['cat'],
  hat = false,
  moment?: Moment,
) {
  const body = { pose: shoulders, bounce, hat, hide: cat?.hide ?? 0, sway: cat?.sway ?? 0 }
  return {
    left: shapeArm(body, paws.left, -1, cat?.left ?? 0),
    right: shapeArm(body, paws.right, 1, cat?.right ?? 0, moment),
  }
}

type Arms = ReturnType<typeof deskArms>

// 桃桃的腮红、额头渐变和星空皮肤的星云都位于身体坐标 y ± 0.4x ≤ 0.38 内。
// 用贝塞尔控制点的凸包排除完全在花纹之外的手臂，省去裁切和渐变重绘。
function shoulderPattern(limb: Limb, coat: LimbCoat, side: number) {
  const { skin, torso } = coat
  if (skin !== catSkins.peach && skin !== catSkins.galaxy) return limb.arm
  const { a, b, c, d, e, f } = torso
  const nx = side * 0.4 * d - b
  const ny = a - side * 0.4 * c
  const limit = nx * e + ny * f + (a * d - b * c) * 0.38
  const p = limb.path
  // 肩口封闭曲线的两个控制点也要计入，取所有抬手高度的最大重叠。
  if (nx * (p[0].x - side * shoulderInset) + ny * (p[0].y - maxOverlap) <= limit) return limb.arm
  if (nx * p[12].x + ny * (p[12].y - maxOverlap) <= limit) return limb.arm
  for (const point of p) if (nx * point.x + ny * point.y <= limit) return limb.arm
  return null
}

// 掌垫和趾纹始终在掌心局部坐标内，复用轮廓，跟随当前帧的掌宽与旋转。
function pawDetails() {
  const pads = new Path2D()
  pads.ellipse(0, 0.18, 0.51, 0.43, 0, 0, 2 * Math.PI)
  pads.moveTo(-0.07, -0.47)
  pads.ellipse(-0.32, -0.47, 0.25, 0.21, 0, 0, 2 * Math.PI)
  pads.moveTo(0.54, -0.51)
  pads.ellipse(0.3, -0.51, 0.24, 0.2, 0, 0, 2 * Math.PI)
  const toes = new Path2D('M-0.23 0.92Q-0.34 0.71 -0.25 0.53M0.23 0.92Q0.3 0.7 0.21 0.55')
  return { pads, toes }
}

let details: ReturnType<typeof pawDetails> | undefined

function paintArm(
  ctx: CanvasRenderingContext2D,
  limb: Limb,
  coat: LimbCoat,
  layered: boolean,
  side: number,
) {
  const { skin: fur } = coat
  const { arm, palm, rx, ry, angle, lift } = limb
  const { x, y } = palm
  const edge = layered ? forearm(limb.path) : limb.edge
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.strokeStyle = fur.edge
  ctx.lineWidth = fur.line
  const fill = layered ? edge : arm
  fillLimb(ctx, fill, coat, layered ? null : shoulderPattern(limb, coat, side))
  if (fur.paw !== fur.coat) {
    tintPaw(ctx, fill, fur, mix(limb.cx, x, 0.69), mix(limb.cy, y + 0.04, 0.69), x, y + 0.04)
  }
  ctx.stroke(edge)
  const art = (details ??= pawDetails())
  if (lift > 0) ctx.clip(arm)
  ctx.translate(x, y)
  ctx.rotate(angle)
  const turn = ease((lift - 0.151) / 0.428)
  ctx.scale(mix(rx, 0.165, turn), mix(ry, 0.178, turn))
  if (turn > 0) {
    ctx.scale(turn, turn)
    ctx.fillStyle = fur.pad
    ctx.fill(art.pads)
  } else {
    ctx.strokeStyle = fur.crease
    ctx.lineWidth = 0.13
    ctx.stroke(art.toes)
  }
  ctx.restore()
}

// 用 de Casteljau 中点细分取腕侧半段。前后层沿同一条曲线相接，
// 填充时自动闭合腕口，描边保持开放，避免手腕上出现横线。
function forearm(p: Contour) {
  const edge = new Path2D()
  function wrist(a: Point, b: Point, c: Point, d: Point, reverse: boolean) {
    const x = (c.x + d.x) / 2
    const y = (c.y + d.y) / 2
    const bx = (b.x + 2 * c.x + d.x) / 4
    const by = (b.y + 2 * c.y + d.y) / 4
    const sx = (a.x + 3 * (b.x + c.x) + d.x) / 8
    const sy = (a.y + 3 * (b.y + c.y) + d.y) / 8
    if (reverse) edge.bezierCurveTo(x, y, bx, by, sx, sy)
    else {
      edge.moveTo(sx, sy)
      edge.bezierCurveTo(bx, by, x, y, d.x, d.y)
    }
  }
  wrist(p[0], p[1], p[2], p[3], false)
  edge.bezierCurveTo(p[4].x, p[4].y, p[5].x, p[5].y, p[6].x, p[6].y)
  edge.bezierCurveTo(p[7].x, p[7].y, p[8].x, p[8].y, p[9].x, p[9].y)
  wrist(p[12], p[11], p[10], p[9], true)
  return edge
}

export function paintDeskArms(
  ctx: CanvasRenderingContext2D,
  arms: Arms,
  pal: Palette,
  scale: number,
  front: Path2D,
  skin: CatSkin,
  torso: DOMMatrix,
  drawCollar?: () => void,
  contactShadow = false,
) {
  const { left, right } = arms
  // 两爪共享同一接触面，投影只裁剪一次。
  ctx.save()
  ctx.clip(front)
  if (contactShadow) ctx.translate(0, 0.022)
  else {
    ctx.shadowColor = pal.shadow
    ctx.shadowBlur = 0.038 * scale
    ctx.shadowOffsetY = 0.022 * scale
  }
  ctx.fillStyle = pal.shadow
  ctx.fill(left.arm)
  ctx.fill(right.arm)
  ctx.restore()

  const coat = limbCoat(ctx, skin, torso, front)
  if (drawCollar) {
    // 先铺连续的肩根底色，领口只覆盖实际相交的部分，前臂再从领口前伸出。
    ctx.save()
    ctx.strokeStyle = skin.edge
    ctx.lineWidth = skin.line
    ctx.lineCap = ctx.lineJoin = 'round'
    fillLimb(ctx, left.arm, coat, shoulderPattern(left, coat, -1))
    ctx.stroke(left.edge)
    fillLimb(ctx, right.arm, coat, shoulderPattern(right, coat, 1))
    ctx.stroke(right.edge)
    ctx.restore()
    drawCollar()
  }
  paintArm(ctx, left, coat, !!drawCollar, -1)
  paintArm(ctx, right, coat, !!drawCollar, 1)
}

export function hitDeskArms(ctx: CanvasRenderingContext2D, arms: Arms, x: number, y: number) {
  const hit = (limb: Limb) => ctx.isPointInPath(limb.arm, x, y)
  return hit(arms.left) || hit(arms.right)
}
