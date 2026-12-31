// P0 的 mode 1。Han Zhang，MIT，见 public/Bongo-Cat-Mver-LICENSE.txt。
// 18 次贝塞尔的控制点来自两段二次曲线和一段三次曲线。参数固定，系数只算一次。
import type { Ctx } from './atlas'
import { drawCoat, tintTip, type StandardPaint } from './coat'

function weights(n: number, t: number) {
  const row = new Float64Array(n + 1)
  let binomial = 1
  for (let i = 0; i <= n; i++) {
    row[i] = binomial * t ** i * (1 - t) ** (n - i)
    binomial *= (n - i) / (i + 1)
  }
  return row
}

const basis = Array.from({ length: 26 }, (_, i) => {
  const row = new Float64Array(8)
  // 压平两轮线性组合，保留 26 个顶点的原始采样位置。
  weights(18, i / 25).forEach((w, j) => {
    const base = j < 6 ? 0 : j < 12 ? 2 : 5
    const part = weights(base === 2 ? 3 : 2, (j - (base === 0 ? 0 : base === 2 ? 6 : 12)) / 6)
    part.forEach((v, k) => row[base + k] += w * v)
  })
  return row
})

export function mouseArm(fx: number, fy: number) {
  const x = -97 * (1 - fx) + 44 * fy + 184
  const y = -76 * (1 - fx) - 40 * fy + 324
  const dist = Math.hypot(211 - x, 159 - y) / 2
  const lx = 211 - 0.7237 * dist, ly = 159 + 0.69 * dist
  const s = x - lx, t = y - ly
  const length = Math.hypot(s, t)
  const a = x + t / length * 60, b = y - s / length * 60
  const span = Math.hypot(258 - a, 228 - b) / 2
  const rx = 258 - 0.6 * span, ry = 228 + 0.8 * span
  const extend = 20 / Math.hypot(a - rx, b - ry)
  const cx = [211, lx, x, x + s * 20 / length, a + (a - rx) * extend, a, rx, 258]
  const cy = [159, ly, y, y + t * 20 / length, b + (b - ry) * extend, b, ry, 228]
  const points = new Float64Array(52)
  for (let i = 0; i < basis.length; i++) {
    let px = -38, py = -50
    for (let k = 0; k < 8; k++) {
      px += basis[i][k] * cx[k]
      py += basis[i][k] * cy[k]
    }
    points[2 * i] = px
    points[2 * i + 1] = py
  }
  return { points, x: (a + x) / 2 - 95, y: (b + y) / 2 - 89 }
}

function border(points: Float64Array, width: number) {
  const path = new Path2D()
  // 两边按相反方向闭合，肩根之间不画横线。
  for (const side of [1, -1]) {
    for (let n = 0; n < 26; n++) {
      const i = side === 1 ? n : 25 - n
      const j = Math.min(i, 24) * 2
      const a = points[j] - points[j + 2], b = points[j + 1] - points[j + 3]
      const d = side * (width - 0.08 * i) / (Math.hypot(a, b) * 2)
      path.lineTo(points[i * 2] + b * d, points[i * 2 + 1] - a * d)
    }
  }
  path.closePath()
  for (const i of [0, 25]) {
    const r = (width - 0.08 * i) / 2
    path.moveTo(points[i * 2] + r, points[i * 2 + 1])
    // 端帽与带状外轮廓同向，否则 nonzero 填充会在肩根扣出小孔。
    path.arc(points[i * 2], points[i * 2 + 1], r, 0, -Math.PI * 2, true)
  }
  return path
}

function build(fx: number, fy: number, body?: DOMMatrix) {
  const { points, x, y } = mouseArm(fx, fy)
  const fill = new Path2D()
  for (let i = 0; i < points.length; i += 2) {
    if (body) {
      // 两端跟随肩膀，靠近掌心的顶点保留原始鼠标落点。
      const u = Math.min(1, Math.min(i, 50 - i) / 18)
      const w = 1 - u * u * (3 - 2 * u)
      const px = points[i], py = points[i + 1]
      points[i] += w * ((body.a - 1) * px + body.c * py + body.e)
      points[i + 1] += w * (body.b * px + (body.d - 1) * py + body.f)
    }
    fill.lineTo(points[i], points[i + 1])
  }
  fill.closePath()
  return { fx, fy, x, y, fill, soft: border(points, 7), line: border(points, 6) }
}

let cached: ReturnType<typeof build> | undefined
export function armAt(fx: number, fy: number, body?: DOMMatrix) {
  if (body && !body.isIdentity) return build(fx, fy, body)
  if (!cached || fx !== cached.fx || fy !== cached.fy) cached = build(fx, fy)
  return cached
}

export function paintArm(ctx: Ctx, arm: ReturnType<typeof build>, art: StandardPaint, body: DOMMatrix) {
  ctx.save()
  ctx.clip(arm.fill)
  ctx.save()
  ctx.transform(body.a, body.b, body.c, body.d, body.e, body.f)
  drawCoat(ctx, art.coat)
  ctx.restore()
  tintTip(ctx, art.tip, arm.x + 57, arm.y + 39)
  ctx.restore()
  ctx.fillStyle = art.edge
  ctx.save()
  ctx.globalAlpha *= 77 / 255
  ctx.fill(arm.soft)
  ctx.restore()
  ctx.fill(arm.line)
}
