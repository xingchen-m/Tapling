import { height, rim, slope, width, type Context } from './cat'

const brown = '#543629'
const metal = '#3a3133'

function paint(ctx: Context, path: Path2D, color: string | CanvasGradient, border = 0, ink = brown) {
  ctx.fillStyle = color
  ctx.fill(path)
  if (border) {
    ctx.strokeStyle = ink
    ctx.lineWidth = border
    ctx.stroke(path)
  }
}

function oval(x: number, y: number, w: number, h: number) {
  const path = new Path2D()
  path.ellipse(x, y, w, h, 0, 0, 2 * Math.PI)
  return path
}

function wood(ctx: Context) {
  ctx.save()
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.transform(1, slope, -0.46, 0.91, 0, rim(0))
  const plank = new Path2D()
  plank.roundRect(42, 0, 557, 74, 13)
  ctx.save()
  ctx.translate(7, 15)
  paint(ctx, plank, '#c58252', 6)
  ctx.clip(plank)
  ctx.fillStyle = '#a9613b'
  ctx.fillRect(42, 30, 42, 67)
  ctx.restore()
  const grain = ctx.createLinearGradient(0, 0, 0, 74)
  grain.addColorStop(0, '#f6c791')
  grain.addColorStop(1, '#ffe5bd')
  paint(ctx, plank, grain, 6)
  ctx.strokeStyle = '#c27b444f'
  ctx.lineWidth = 3
  ctx.stroke(new Path2D(
    'M60 30 C96 30 127 20 169 26 S237 27 263 24 M259 54 Q285 50 326 54 T431 53' +
    'M443 53 h18 M525 21 q33 3 54 -1 M63 56 l33 -2 M541 46 q13 -3 38 1',
  ))
  ctx.strokeStyle = '#fff6dc99'
  ctx.lineWidth = 4
  ctx.stroke(new Path2D('M57 64 C146 64 169 64 212 64 M486 64 h84'))
  ctx.restore()
}

function drum(ctx: Context, x: number, y: number, scale: number, down: boolean) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.lineCap = ctx.lineJoin = 'round'
  const d = down ? 5 : 0
  const barrel = ctx.createLinearGradient(-98, 0, 98, 0)
  for (const [p, color] of [
    [0, '#9a4d2a'], [0.24, '#df8745'], [0.54, '#ffc875'], [0.88, '#df8745'], [1, '#a64d32'],
  ] as const) barrel.addColorStop(p, color)
  const base = new Path2D('M-93 4 L-76 68 C-69 100 69 100 76 68 L93 4 Z')
  paint(ctx, base, barrel, 5.5)
  ctx.save()
  ctx.clip(base)
  ctx.lineWidth = 2.5
  ctx.strokeStyle = '#7a442435'
  ctx.stroke(new Path2D('M-64 30 l6 48 M-18 40 l2 60 M27 37 l-3 58 M69 30 l-7 50'))
  paint(ctx, new Path2D('M-97 50 C-66 96 66 96 97 50 V115 H-97 Z'), metal)
  ctx.strokeStyle = '#635452'
  ctx.lineWidth = 3
  ctx.stroke(new Path2D('M-77 64 Q0 103 77 64'))
  ctx.restore()

  // 鼓耳在鼓皮后方。受压时只压低上圈，底座保持固定。
  for (const side of [-1, 1]) {
    for (const outer of [true, false]) {
      const dx = outer ? 91 : 43
      const y0 = outer ? 15 : 36
      const y1 = outer ? 62 : 86
      ctx.save()
      ctx.translate(side * dx, y0 + d)
      ctx.transform(1, 0, -side * (outer ? 0.25 : 0.08), 1, 0, 0)
      const height = y1 - y0 - d
      const pin = new Path2D()
      pin.roundRect(-5.2, 0, 10.4, height, 4)
      paint(ctx, pin, '#e2d9d2', 3.8, metal)
      const nut = new Path2D()
      nut.roundRect(-7, height - 11, 14, 11, 3)
      paint(ctx, nut, '#716064', 3.6, metal)
      ctx.restore()
    }
  }
  ctx.translate(0, d)
  paint(ctx, oval(0, 9, 100, 36), metal, 5, metal)
  paint(ctx, oval(0, 0, 100, 36), '#efb66d', 5, metal)
  const skin = ctx.createLinearGradient(0, -31, 0, 30)
  skin.addColorStop(0, down ? '#ffe09a' : '#ffe7bd')
  skin.addColorStop(1, down ? '#ffedc6' : '#fff9ec')
  paint(ctx, oval(0, -2, 94, 32), skin)
  ctx.strokeStyle = '#d49b6480'
  ctx.lineWidth = 2.2
  ctx.stroke(oval(0, -2, 84, 26))
  ctx.restore()
}

export type Table = 'wood' | 'bongo'
export type Press = { left: boolean; right: boolean }

// 同一个点决定鼓面、落爪的投影与拍击标记。坐标沿用原稿，单位为 px。
const centers = {
  wood: [[166, 228], [420, 270]],
  bongo: [[187, 216], [396, 251]],
} as const

function contact(ctx: Context, x: number, y: number, left: boolean) {
  ctx.save()
  ctx.translate(x, y)
  paint(ctx, oval(0, 0, 45, 11), '#7d402332')
  ctx.scale(left ? -1 : 1, 1)
  ctx.strokeStyle = '#e36041'
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  ctx.stroke(new Path2D('M42 -1 l10 -4 M33 9 l8 6 M13 12 l3 8'))
  ctx.restore()
}

function paintTable(ctx: Context, desk: Table, hold: Press) {
  const [a, b] = centers[desk]
  if (desk === 'wood') wood(ctx)
  else {
    ctx.fillStyle = metal
    ctx.fillRect(275, 249, 40, 20)
    drum(ctx, a[0], a[1], 1.02, hold.left)
    drum(ctx, b[0], b[1], 0.975, hold.right)
  }
  if (hold.left) contact(ctx, a[0] - (desk === 'wood' ? 0 : 7), a[1] + (desk === 'wood' ? 0 : 9), true)
  if (hold.right) contact(ctx, b[0], b[1] + (desk === 'wood' ? 0 : 14), false)
}

// 两种毛色共享桌面，每款最多四种按压状态，只缓存桌沿以下的部分。
const cache: Record<Table, HTMLCanvasElement[]> = { wood: [], bongo: [] }
export function furniture(ctx: Context, desk: Table, hold: Press) {
  const top = 144
  const state = Number(hold.left) + 2 * Number(hold.right)
  const layers = cache[desk]
  if (!layers[state]) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height - top
    const target = canvas.getContext('2d')!
    target.translate(0, -top)
    paintTable(target, desk, hold)
    layers[state] = canvas
  }
  ctx.drawImage(layers[state], 0, top)
}
