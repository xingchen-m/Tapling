import { ease, ink, paper, red, type PropPose } from './art'

const drawing = [
  [0, -0.055], [-0.067, -0.12], [-0.14, -0.11], [-0.18, -0.045],
  [-0.15, 0.06], [0, 0.16], [0.15, 0.06], [0.18, -0.045],
  [0.14, -0.11], [0.067, -0.12], [0, -0.055],
]

// 笔尖、握笔点和纸面共用一次轨迹采样。展示时，右爪从笔杆滑到纸张右侧。
export function sketch(t: number): PropPose {
  const lift = ease((t - 0.65) / 0.12) * (1 - ease((t - 0.87) / 0.09))
  const cy = 0.6 - lift * 0.1
  const step = ease((t - 0.09) / 0.52) * (drawing.length - 1)
  const i = Math.min(Math.floor(step), drawing.length - 2)
  const [x, y] = drawing[i], [u, v] = drawing[i + 1]
  const tip: [number, number] = [x + (u - x) * (step - i), cy + y + (v - y) * (step - i)]
  const away = ease((t - 0.61) / 0.09)
  const px = tip[0] + (0.37 - tip[0]) * away
  const py = tip[1] + (cy + 0.19 - tip[1]) * away
  // 画到纸的左边时笔杆放平，右手只需沿着原弧线滑动。
  const end: [number, number] = [px + 0.22 - 0.4 * px, py - 0.214 - (py - 0.6) * 0.4]
  return {
    lift,
    left: { x: 206, y: 238 - 18 * lift, turn: 0.78 },
    right: { x: 311 + 136 * px, y: 228 + 128 * (py - 0.6) + 27 * px, turn: -0.16 - 1.6 * px },
    paint(art) {
      art.box(-0.49, cy - 0.218, 0.98, 0.436, paper)
      const lines = drawing.slice(0, i + 1).map(([a, b]): [number, number] => [a, b + cy])
      art.line([...lines, tip], ink, 0.021)
      if (away === 1) return
      art.line([[px, py], end], ink, 0.049, 1 - away)
      art.line([[px + (end[0] - px) * 0.17, py + (end[1] - py) * 0.17], end], red, 0.034, 1 - away)
    },
  }
}
