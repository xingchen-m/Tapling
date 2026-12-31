// Port of BongoCatMver/src/catfunc.cpp (MIT, Han Zhang). See mver/LICENSE.
import { decoration } from './mver/config.json'

export type Point = [number, number]

// 原版用 n! / 1000 的查表系数，最高用到 18 次。三个分段取样后还会整体再取样一次。
const fact = [
  .001, .001, .002, .006, .024, .12, .72, 5.04, 40.32, 362.88, 3628.8, 39916.8, 479001.6,
  6227020.8, 87178291.2, 1307674368, 20922789888, 355687428096, 6402373705728,
]
function bezier(t: number, points: Point[]): Point {
  let x = 0, y = 0
  const n = points.length - 1
  for (let i = 0; i <= n; i++) {
    const weight = fact[n] / (fact[i] * fact[n - i]) * t ** i * (1 - t) ** (n - i)
    x += points[i][0] * weight
    y += points[i][1] * weight
  }
  return [x / 1000, y / 1000]
}

// mode1_standard.cpp::draw → setrighthand。输入是工作区内从左上到右下的归一化位置。
export function rightHand(fx: number, fy: number) {
  if (decoration.leftHanded) fx = 1 - fx
  const x = -97 * fx + 44 * fy + 184
  const y = -76 * fx - 40 * fy + 324
  const dx = -38 + decoration.hand_offset[0]
  const dy = -50 + decoration.hand_offset[1]

  const start: Point = [211, 159], end: Point = [258, 228]
  const dist = Math.hypot(211 - x, 159 - y)
  const left: Point = [211 - .7237 * dist / 2, 159 + .69 * dist / 2]
  const s = x - left[0], t = y - left[1]
  const len = Math.hypot(s, t)
  const a = x + t / len * 60, b = y - s / len * 60
  const span = Math.hypot(258 - a, 228 - b)
  const right: Point = [258 - .6 * span / 2, 228 + .8 * span / 2]
  const s2 = a - right[0], t2 = b - right[1]
  const push = 20 / len, push2 = 20 / Math.hypot(s2, t2)
  const outside: Point = [x, y], inside: Point = [a, b]
  const tip: Point[] = [outside, [x + s * push, y + t * push], [a + s2 * push2, b + t2 * push2], inside]

  const pss: Point[] = [start]
  for (let i = 1; i < 6; i++) pss.push(bezier(i / 6, [start, left, outside]))
  pss.push(outside)
  for (let i = 1; i < 6; i++) pss.push(bezier(i / 6, tip))
  pss.push(inside)
  for (let i = 5; i > 0; i--) pss.push(bezier(i / 6, [end, right, inside]))
  pss.push(end)

  const points: Point[] = []
  for (let i = 0; i <= 25; i++) {
    const [px, py] = i === 0 ? start : i === 25 ? end : bezier(i / 25, pss)
    points.push([px + dx, py + dy])
  }
  const mouseX = (a + x) / 2 - 52 - 15 + dx + decoration.offsetX[0]
  const mouseY = (b + y) / 2 - 34 + 5 + dy + decoration.offsetY[0]
  return { points, mouseX, mouseY }
}

// drawline 用沿各段法线展开的三角带。末点沿用最后一段方向，肩根之间不描线。
export function edgeStrip(points: Point[], width: number) {
  const strip: Point[] = []
  for (let i = 0; i < points.length; i++) {
    const j = Math.min(i, points.length - 2)
    const vx = points[j][0] - points[j + 1][0]
    const vy = points[j][1] - points[j + 1][1]
    const length = Math.hypot(vx, vy)
    const dx = vy / length * width / 2, dy = -vx / length * width / 2
    const [x, y] = points[i]
    strip.push([x + dx, y + dy], [x - dx, y - dy])
    width -= .08
  }
  return strip
}
