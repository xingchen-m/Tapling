import type { DeskPaws } from '../anatomy/arms'
import type { PastimeFrame } from '../brain'

type Point = [number, number]
const cat: Point[] = [
  [0, -0.055],
  [-0.067, -0.12],
  [-0.14, -0.11],
  [-0.18, -0.045],
  [-0.15, 0.06],
  [0, 0.16],
  [0.15, 0.06],
  [0.18, -0.045],
  [0.14, -0.11],
  [0.067, -0.12],
  [0, -0.055],
]

function ease(t: number) {
  const u = Math.max(0, Math.min(1, t))
  return u * u * (3 - 2 * u)
}

// 展示作品时角色跟着纸面抬起，让双眼和肩膀都留在画纸上沿之外。
export function paperLift(t: number) {
  return ease((t - 0.65) / 0.12) * (1 - ease((t - 0.87) / 0.09))
}

// 所有道具在工位坐标中绘制，笔尖和前爪共用同一笔画进度。
export function drawPastime(ctx: CanvasRenderingContext2D, frame: PastimeFrame, paws: DeskPaws) {
  const { kind, amount, progress: t } = frame
  const wave = Math.sin(t * Math.PI * 6)
  const paper = '#fff6df',
    ink = '#503d35',
    red = '#c8492c'
  ctx.save()
  ctx.globalAlpha *= amount
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = ink
  ctx.lineWidth = 0.014
  // 同一批轮廓用于接收爪影、遮挡衣领和命中检测。
  const shapes: Path2D[] = []
  function fill(shape: Path2D, color: string) {
    shapes.push(shape)
    ctx.fillStyle = color
    ctx.fill(shape)
    ctx.stroke(shape)
  }
  function box(x: number, y: number, w: number, h: number, color: string) {
    const shape = new Path2D()
    shape.roundRect(x, y, w, h, 0.035)
    fill(shape, color)
  }
  function oval(x: number, y: number, w: number, h: number, color: string) {
    const shape = new Path2D()
    shape.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    fill(shape, color)
  }
  function line(points: Point[], color = ink, width = 0.014) {
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
    ctx.strokeStyle = ink
    ctx.lineWidth = 0.014
  }
  function hold(side: 'left' | 'right', x: number, y: number) {
    const p = paws[side]
    p.grip = frame
    p.x += (x - p.x) * amount
    p.y += (y - p.y) * amount
  }
  if (kind === 'draw') {
    const lift = paperLift(t)
    const cy = 0.6 - lift * 0.1
    const path = cat
    box(-0.49, cy - 0.218, 0.98, 0.436, paper)
    const step = ease((t - 0.09) / 0.52) * (path.length - 1)
    const i = Math.min(Math.floor(step), path.length - 2)
    const [x, y] = path[i],
      [u, v] = path[i + 1]
    const tip: Point = [x + (u - x) * (step - i), cy + y + (v - y) * (step - i)]
    line([...path.slice(0, i + 1).map(([a, b]): Point => [a, b + cy]), tip], ink, 0.021)
    const away = ease((t - 0.61) / 0.09)
    const px = tip[0] + (0.37 - tip[0]) * away,
      py = tip[1] + (cy + 0.19 - tip[1]) * away
    ctx.save()
    ctx.globalAlpha *= 1 - away
    line(
      [
        [px, py],
        [px + 0.16, py - 0.24],
      ],
      ink,
      0.049,
    )
    line(
      [
        [px + 0.03, py - 0.045],
        [px + 0.16, py - 0.24],
      ],
      red,
      0.034,
    )
    ctx.restore()
    hold('left', -0.45, cy + 0.02)
    hold('right', px + 0.11, py - 0.165)
  } else if (kind === 'read') {
    box(-0.54, 0.31, 1.08, 0.48, '#806255')
    for (const side of [-1, 1]) {
      const x = side < 0 ? -0.5 : 0
      box(x, 0.31, 0.5, 0.43, paper)
      for (let i = 0; i < 4; i++)
        line(
          [
            [x + 0.09, 0.39 + i * 0.073],
            [x + 0.38 - (i % 2) * 0.08, 0.39 + i * 0.073],
          ],
          '#b39778',
        )
      hold(side < 0 ? 'left' : 'right', side * 0.5, 0.56)
    }
    const turn = Math.cos(ease((t - 0.38) / 0.27) * Math.PI)
    if (Math.abs(turn) < 0.99) box(Math.min(0, turn * 0.49), 0.3, 0.49 * Math.abs(turn), 0.42, '#f2e6c8')
  } else if (kind === 'drink') {
    const rise = 0.286
    const y = 0.48 - rise * ease((t - 0.12) / 0.25) * (1 - ease((t - 0.63) / 0.25))
    oval(0.24, y + 0.1, 0.1, 0.085, paper)
    box(-0.21, y, 0.42, 0.26, paper)
    oval(0, y, 0.21, 0.055, '#915b3c')
    oval(0, y + 0.14, 0.046, 0.046, red)
    hold('left', -0.2, y + 0.13)
    hold('right', 0.24, y + 0.1)
  } else {
    const x = 0.43 * wave,
      y = 0.64 - 0.15 * (1 - wave * wave)
    const color = '#332e30'
    oval(x, y, 0.123, 0.123, color)
    oval(x - 0.045, y - 0.04, 0.023, 0.023, paper)
    hold('left', -0.54, 0.42 + 0.2 * Math.max(0, -wave))
    hold('right', 0.54, 0.42 + 0.2 * Math.max(0, wave))
  }
  ctx.restore()
  return shapes
}
