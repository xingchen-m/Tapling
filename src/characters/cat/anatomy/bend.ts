import type { ReachFrame } from '../desktop/reach'
import type { Ctx } from '../standard/atlas'

function smooth(value: number) {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}

function around(x: number, y: number, dx: number, dy: number, degrees: number) {
  return new DOMMatrix().translateSelf(x + dx, y + dy).rotateSelf(degrees).translateSelf(-x, -y)
}

export function applyMatrix(ctx: Ctx, m: DOMMatrix) {
  ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f)
}

function point(m: DOMMatrix, x: number, y: number): [number, number] {
  return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]
}

// 轮廓从 P0 鼠标爪原有的开口出发，经过两只耳朵直到桌沿。头后方没有第二条背线。
function outline(upper: DOMMatrix, lower: DOMMatrix, crest: number, reach: number, bend: number, rise: number) {
  const top = (x: number, y: number) => point(upper, x, y)
  const front = (x: number, y: number) => point(lower, x, y)
  const edge = new Path2D()
  edge.moveTo(173, 109)
  edge.bezierCurveTo(199 + 18 * crest, 83 - 27 * crest, ...top(227 - 28 * crest, 68 + 24 * crest), ...top(266, 52))
  edge.bezierCurveTo(...top(274, 41), ...top(289, 22), ...top(296, 22))
  edge.bezierCurveTo(...top(303, 21), ...top(308, 34), ...top(315, 55))
  edge.bezierCurveTo(...top(363 + 6 * crest, 65 + 10 * crest), ...front(412 - 8 * bend, 89 + bend + 8 * rise), ...front(443, 109))
  edge.bezierCurveTo(...front(456, 101), ...front(473, 90), ...front(481, 89))
  edge.bezierCurveTo(...front(493, 87), ...front(487, 142), ...front(473, 172))
  edge.bezierCurveTo(...front(490 + 9 * bend, 195), 502 + 94 * reach + 14 * rise, 221, 503 + 80 * reach, 274)
  const area = new Path2D(edge)
  area.lineTo(226, 282)
  area.lineTo(214, 174)
  area.lineTo(168, 151)
  area.closePath()
  return { area, edge }
}

// C 方案。腰先抬起，脸沿弧线向下探。键位越靠外，弯腰幅度越大。内侧键只转爪。
export function bendPose(frame: ReachFrame, headroom: number) {
  const { x, progress, age, returning } = frame
  const p = progress * 1.42 - 0.42
  const amount = frame.outer ? Math.min(1, (x - 495) / 46) : 0
  const crest = smooth((p + 0.42) / 0.94) * amount
  const reach = smooth((p + 0.21) / 1.02) * amount
  const bend = smooth((p - 0.09) / 0.91) * amount
  const rise = smooth((p + 0.35) / 0.77) * (1 - smooth((p - 0.39) / 0.61)) * amount
  const bump = returning ? 0 : Math.sin(age * 25) * Math.exp(-age * 14) * amount
  const face = around(300, 150, 111 * reach, -14 * reach - (returning ? 40 : 58) * rise + 6 * bump,
    17 * bend - rise + 1.4 * bump)
  const lift = Math.min(70 * crest + 32 * rise - 4 * bump, headroom + 14)
  const upper = around(296, 22, 70 * crest, -lift, 10 * bend)
  const lower = around(481, 89, 104 * reach + 8 * rise, 14 * bend - 59 * rise + 9 * bump, 19 * bend - 4 * rise)
  // 帽子跟随两耳中点，眼镜和领口跟随脸。各配件自身不变形。
  const hat = around(388, 56, 35 * crest + 52 * reach + 4 * rise, (14 * bend - 59 * rise - lift) / 2, 14 * bend)
  return { ...outline(upper, lower, crest, reach, bend, rise), face, upper, lower, hat, p, amount, frame, crest }
}

export type BendPose = ReturnType<typeof bendPose>

// 掌尖在原图 (436,327)，与掌根相距 114。肩根跟随脸，落键时只平移和旋转原手型。
export function keyPaw(pose: BendPose, body: DOMMatrix) {
  const { p, amount, frame, face } = pose
  if (p < 0) {
    const flip = smooth((p + 0.42) / 0.42)
    return face.multiply(around(423, 220, -9 * flip, -3 * flip, 57 * flip))
  }
  const { x, y } = frame
  const angle = frame.outer ? 0.236 + (326 - y) * 0.005 : -Math.asin(Math.min(0.8, (359 - x) / 114))
  const target = around(300, 150, 111 * amount, -14 * amount, 17 * amount)
  const root = target.inverse().transformPoint({ x: x - 114 * Math.sin(angle), y: y - 114 * Math.cos(angle) })
  const v = smooth((p - 0.1) / 0.9)
  const start = body.multiply(face).transformPoint({ x: 402 + (root.x - 402) * v, y: 173 + (root.y - 173) * v })
  const theta = 0.73 + (angle - 0.73) * smooth(p / 0.95)
  const matrix = new DOMMatrix().translateSelf(start.x, start.y).rotateSelf(-theta * 180 / Math.PI)
    .scaleSelf(0.92, 1).translateSelf(-436, -213)
  // 消除呼吸和按压回弹带来的漂移，保持长按时的键心不动。
  const lock = smooth((p - 0.72) / 0.28)
  const [tx, ty] = point(matrix, 436, 327)
  matrix.e += (x - tx) * lock
  matrix.f += (y - ty) * lock
  return matrix
}
