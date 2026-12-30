import type { CatSkin } from '../skins'
import type { Palette } from '../../../engine/render/palette'
import type { Point } from '../../../shared/types'
import type { MascotSnapshot } from '../brain'

type Paw = Point & { press: number; roll: number; grip?: MascotSnapshot['pastime'] }
export type DeskPaws = { left: Paw; right: Paw }

function ease(value: number) {
  const p = Math.max(0, Math.min(1, value))
  return p * p * (3 - 2 * p)
}

function mix(a: number, b: number, weight: number) {
  return a + (b - a) * weight
}

// 肩膀沿躯干外缘小幅滑动。歪头时约束的是桌面高度，衣饰和头部仍可独立倾斜。
const profile = { reach: 0.657, top: 0.225, inner: 0.372, width: 0.153, depth: 0.131 }
function shoulder(side: number, pose: DOMMatrix, bounce: number, hide: number) {
  const { reach, top, inner } = profile
  const project = (x: number, y: number) => pose.transformPoint({ x, y: y + bounce })
  const target = project(0.04 + side * reach, top)
  // 下蹲时肩膀随身体一起退到桌后，解除歪头时的高度约束。
  const follow = ease(hide / 0.16)
  const adjustment = (1 - follow) * Math.max(-0.153, Math.min(0.084, 0.81 * (top - target.y)))
  const y = top + adjustment
  const x = side < 0 ? -0.611 + 1.25 * (y - 0.23) ** 2 : 0.726 - 0.64 * (y - 0.209) ** 2
  const outer = project(x, y)
  const chest = project(0.04 + side * inner, top + 0.056)
  chest.y = mix(Math.min(0.309, mix(top + 0.061, chest.y, 0.49)), chest.y, follow)
  return { outer, chest }
}

// 三幅关键姿势共用同一组节点，每段都按「外肩、外腕、趾尖、内腕、胸口」排列。
// 抬掌从侧面翻向观众。掌心、趾纹和命中跟随同一组坐标，不根据爪子高低翻转弧线。
type Contour = [Point, Point, Point, Point, Point, Point, Point, Point, Point, Point, Point, Point, Point]
type Frame = { path: Contour; palm: Point; angle: number }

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

function restFrame(outer: Point, chest: Point, palm: Point, side: number, rx: number, ry: number): Frame {
  const dx = (outer.x + chest.x) * 0.5 - palm.x
  const dy = palm.y - (outer.y + chest.y) * 0.5
  const angle = Math.atan2(dx, Math.max(0.147, dy)) * 0.72
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const local = (x: number, y: number) => point(palm.x + x * cos - y * sin, palm.y + x * sin + y * cos)
  // 掌端用两段同切线的四分之一椭圆。长距离伸爪时只延长肘弯，掌宽保持不变。
  const k = 0.552285
  const r = side * rx
  const reach = Math.hypot(dx, dy)
  const wrist = Math.min(0.148, reach * 0.34)
  const elbow = Math.min(0.249, Math.max(0.061, dy * 0.71 + Math.max(0, dx * side) * 0.27))
  // 腕部略收，掌尖受压时向两侧摊开。
  const wristWidth = r * 0.88
  const p2 = local(wristWidth, -wrist)
  const p10 = local(-wristWidth, -wrist * 0.81)
  // 外侧控制点沿颊侧向下切线起势，同时纵向约束在肩根与腕口之间，避免折角、凹陷和喇叭口。
  const outerSpan = p2.y - outer.y
  const outward = Math.max(0, (p2.x - outer.x) * side)
  const p1 = point(
    outer.x + side * (0.008 + outward * 0.08),
    outerSpan > 0 ? outer.y + Math.min(elbow, Math.max(0.052, outerSpan * 0.58)) : outer.y + outerSpan * 0.5,
  )
  const innerDrop = Math.max(0.018, elbow * 0.41 - side * dx * 0.19)
  const innerSpan = p10.y - chest.y
  const p11 = point(
    chest.x + side * 0.021,
    innerSpan > 0
      ? chest.y + Math.min(innerDrop, Math.max(0.024, innerSpan * 0.65))
      : chest.y + innerSpan * 0.5,
  )
  return {
    path: [
      outer,
      p1,
      p2,
      local(r, 0),
      local(r, k * ry),
      local(k * r, ry),
      local(0, ry),
      local(-k * r, ry),
      local(-r, k * ry),
      local(-r, 0),
      p10,
      p11,
      chest,
    ],
    palm,
    angle,
  }
}

// 托腮、护脸和合掌时手腕可折回胸前。用肘到掌心的法线定位腕口两侧，
// 让控制点沿前臂方向有序排列，手掌跨过肩线也不会翻折、自交。
function reachFrame(
  pose: DOMMatrix,
  bounce: number,
  form: typeof profile,
  palm: Point,
  side: number,
  rx: number,
  ry: number,
): Frame {
  const elbow = pose.transformPoint({ x: 0.04 + side * form.reach * 0.56, y: bounce + form.top + 0.086 })
  const dx = palm.x - elbow.x
  const dy = palm.y - elbow.y
  const angle = Math.atan2(-dx, dy)
  const span = Math.max(0.081, Math.hypot(dx, dy))
  const n = Math.cos(angle)
  const t = Math.sin(angle)
  const local = (x: number, y: number) => point(palm.x + x * n - y * t, palm.y + x * t + y * n)
  const r = rx * side
  const k = 0.552285
  return {
    path: [
      local(0.85 * r, -span),
      local(1.06 * r, -0.73 * span),
      local(r, -0.39 * span),
      local(r, 0),
      local(r, k * ry),
      local(k * r, ry),
      local(0, ry),
      local(-k * r, ry),
      local(-r, k * ry),
      local(-r, 0),
      local(-r, -0.42 * span),
      local(-1.08 * r, -0.72 * span),
      local(-0.85 * r, -span),
    ],
    palm,
    angle,
  }
}

function waveFrame(pose: DOMMatrix, bounce: number, side: number, sway: number, high: boolean): Frame {
  const dx = sway * (side < 0 ? 0.078 : 0.047)
  const dy = sway * side * 0.038
  const at = (x: number, y: number, amount = 1) =>
    pose.transformPoint({ x: x + dx * amount, y: y + bounce + dy * amount })
  const angle = Math.atan2(pose.b, pose.a)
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

function shapeArm(
  pose: DOMMatrix,
  bounce: number,
  paw: Paw,
  side: number,
  cat?: MascotSnapshot['cat'],
  dressed = false,
) {
  const { outer, chest } = shoulder(side, pose, bounce, cat?.hide ?? 0)
  const form = profile
  const free = 1 - (paw.grip?.amount ?? 0)
  const rx = form.width + 0.012 * paw.press
  const ry = form.depth - 0.014 * paw.press
  // 道具退场时逐渐收回手腕。
  paw.y -= free * ry * 0.78 * ease((paw.y - 0.56) / 0.18)
  const lift = cat ? (side < 0 ? cat.left : cat.right) * (1 - cat.hide) : 0
  const palm = point(paw.x, paw.y + 0.009 - 0.024 * paw.press + (cat?.hide ?? 0) * 0.58)
  const roll = Math.max(ease(paw.roll * 2.1), ease((0.274 - palm.y) / 0.119))
  const frame = restFrame(outer, chest, palm, side, rx, ry)
  if (roll > 0) blend(frame, reachFrame(pose, bounce, form, palm, side, rx, ry), roll)
  if (lift > 0 && cat) {
    blend(frame, waveFrame(pose, bounce, side, cat.sway, false), ease(lift * 2))
    if (lift > 0.5) blend(frame, waveFrame(pose, bounce, side, cat.sway, true), ease(lift * 2 - 1))
    paw.x = frame.palm.x
    paw.y = frame.palm.y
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
  const raised = dressed
  if (raised || roll > 0.12) {
    // 手肘抵住桌面或翻到衣领外时沿两侧切线收圆。只有翻到领口外的前肢才画出整圈线。
    const radius = Math.min(0.119, 0.56 * Math.hypot(end.x - start.x, end.y - start.y))
    const extend = (p: Point, last: Point) => {
      const dx = p.x - last.x
      const dy = p.y - last.y
      const k = radius / Math.max(0.018, Math.hypot(dx, dy))
      return point(p.x + dx * k, p.y + dy * k)
    }
    const a = extend(end, path[11])
    const b = extend(start, path[1])
    arm.bezierCurveTo(a.x, a.y, b.x, b.y, start.x, start.y)
    arm.closePath()
  } else {
    const overlap = (1 - ease(lift * 2)) * (1 - roll) * 0.028
    arm.bezierCurveTo(end.x, end.y - overlap, start.x - side * 0.052, start.y - overlap, start.x, start.y)
  }
  return {
    arm,
    edge: raised ? arm : edge,
    palm: frame.palm,
    cx: (start.x + end.x) * 0.5,
    cy: (start.y + end.y) * 0.5,
    angle: frame.angle,
    rx,
    ry,
    lift,
    raised,
  }
}

type Limb = ReturnType<typeof shapeArm>

export function deskArms(
  paws: DeskPaws,
  shoulders: DOMMatrix,
  bounce: number,
  cat?: MascotSnapshot['cat'],
  dressed = false,
) {
  return {
    left: shapeArm(shoulders, bounce, paws.left, -1, cat, dressed),
    right: shapeArm(shoulders, bounce, paws.right, 1, cat, dressed),
  }
}

type Arms = ReturnType<typeof deskArms>

function paintArm(ctx: CanvasRenderingContext2D, limb: Limb, fur: CatSkin) {
  const {
    arm,
    edge,
    palm: { x, y },
    cx,
    cy,
    rx,
    ry,
    angle,
    lift,
  } = limb
  const width = fur.line
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.strokeStyle = fur.edge
  ctx.lineWidth = width
  const coat = ctx.createLinearGradient(cx, cy, x, y + 0.04)
  coat.addColorStop(0, fur.coat)
  coat.addColorStop(0.23, fur.coat)
  coat.addColorStop(0.69, fur.coat)
  coat.addColorStop(1, fur.paw)
  ctx.fillStyle = coat
  ctx.fill(arm)
  ctx.stroke(edge)
  ctx.clip(arm)
  ctx.translate(x, y)
  ctx.rotate(angle)
  const turn = ease((lift - 0.151) / 0.428)
  ctx.scale(mix(rx, 0.165, turn), mix(ry, 0.178, turn))
  if (turn > 0) {
    ctx.scale(turn, turn)
    ctx.fillStyle = fur.pad
    ctx.beginPath()
    ctx.ellipse(0, 0.18, 0.51, 0.43, 0, 0, 2 * Math.PI)
    ctx.moveTo(-0.07, -0.47)
    ctx.ellipse(-0.32, -0.47, 0.25, 0.21, 0, 0, 2 * Math.PI)
    ctx.moveTo(0.54, -0.51)
    ctx.ellipse(0.3, -0.51, 0.24, 0.2, 0, 0, 2 * Math.PI)
    ctx.fill()
  } else {
    ctx.strokeStyle = fur.crease
    ctx.lineWidth = 0.13
    ctx.beginPath()
    ctx.moveTo(-0.23, 0.92)
    ctx.quadraticCurveTo(-0.34, 0.71, -0.25, 0.53)
    ctx.moveTo(0.23, 0.92)
    ctx.quadraticCurveTo(0.3, 0.7, 0.21, 0.55)
    ctx.stroke()
  }
  ctx.restore()
}

// 每只前肢只填色描边一次。搭在桌上的前爪从领口下面伸出，抬起的手掌越过领口。
export function paintDeskArms(
  ctx: CanvasRenderingContext2D,
  arms: Arms,
  pal: Palette,
  scale: number,
  front: Path2D,
  skin: CatSkin,
  drawCollar?: () => void,
) {
  function paint(limb: Limb) {
    ctx.save()
    ctx.clip(front)
    ctx.shadowColor = pal.shadow
    ctx.shadowBlur = 0.038 * scale
    ctx.shadowOffsetY = 0.022 * scale
    ctx.fillStyle = pal.shadow
    ctx.fill(limb.arm)
    ctx.restore()

    paintArm(ctx, limb, skin)
  }
  if (!arms.left.raised) paint(arms.left)
  if (!arms.right.raised) paint(arms.right)
  drawCollar?.()
  if (arms.left.raised) paint(arms.left)
  if (arms.right.raised) paint(arms.right)
}

export function hitDeskArms(ctx: CanvasRenderingContext2D, arms: Arms, x: number, y: number) {
  const hit = (limb: Limb) => ctx.isPointInPath(limb.arm, x, y)
  return hit(arms.left) || hit(arms.right)
}
