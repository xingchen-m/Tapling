// 与头部 SVG 共用千分制控制点。左颊从下往上画，右颊从上往下画。
type Pair = `${number} ${number}`
type Curve = `Q${Pair} ${Pair}` | `C${Pair} ${Pair} ${Pair}`

function cheek(start: Pair, path: Curve, span: number, limit: number) {
  const [x, y] = start.split(' ').map(Number)
  const [cx, cy, dx, dy, ex, ey] = path.slice(1).split(' ').map(Number)
  const cubic = path[0] === 'C'
  return {
    start,
    path,
    // 高度只控制肩根在脸颊上的滑动范围。用 de Casteljau 最后一段同时取位置与 dx/dy。
    sample(height: number) {
      const t = Math.max(0, Math.min(limit, (height * 1000 - y) / span))
      const u = 1 - t
      let ax = x * u + cx * t
      let ay = y * u + cy * t
      let bx = cx * u + dx * t
      let by = cy * u + dy * t
      if (cubic) {
        ax = ax * u + bx * t
        ay = ay * u + by * t
        bx = bx * u + (dx * u + ex * t) * t
        by = by * u + (dy * u + ey * t) * t
      }
      return { x: (ax * u + bx * t) / 1000, y: (ay * u + by * t) / 1000, slope: (bx - ax) / (by - ay) }
    },
  }
}

export const bareCheek = cheek('-608 204', 'Q-581 -176 -341 -322', -760, 0.42)
export const cappedCheek = cheek('-608 204', 'Q-589 -134 -481 -245', -676, 0.42)
export const rightCheek = cheek('674 -36', 'C725 59 743 224 708 365', 380, 0.68)
