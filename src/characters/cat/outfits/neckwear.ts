import type { ScarfPose } from './scarf'

function place(ctx: CanvasRenderingContext2D, pose: ScarfPose) {
  ctx.save()
  ctx.translate(pose.x, pose.y)
  ctx.rotate(pose.tilt)
  ctx.scale(pose.radius / 100, pose.depth / 100)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  return Math.max(-1, Math.min(1, (pose.tailY + 14) / 50))
}

function liftTail(ctx: CanvasRenderingContext2D, slope: number) {
  ctx.transform(1, -slope, 0, 1, 0, -80 * slope)
}

function stroke(ctx: CanvasRenderingContext2D, path: Path2D, color: string, width: number) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke(path)
}

function fill(ctx: CanvasRenderingContext2D, path: Path2D, color: string | CanvasGradient, edge?: string) {
  ctx.fillStyle = color
  ctx.fill(path)
  if (edge) stroke(ctx, path, edge, 2.4)
}

function knotPaths(ctx: CanvasRenderingContext2D) {
  const satin = ctx.createLinearGradient(-100, -6, 97, 20)
  satin.addColorStop(0, '#a31c29')
  satin.addColorStop(0.22, '#f64a30')
  satin.addColorStop(0.44, '#b8112b')
  satin.addColorStop(0.77, '#e93121')
  satin.addColorStop(1, '#870e28')
  return {
    satin,
    lining: new Path2D('M-98 5L-98 -15C-69 -39 71 -39 98 -17L98 3Q18 -18 -98 5Z'),
    collar: new Path2D('M-99 -15Q-76 -4 -21 3Q44 5 98 -17L101 6L86 16Q42 31 -21 29Q-78 25 -101 7Z'),
    fold: new Path2D('M-21 3Q21 15 92 -6Q68 14 3 21L-21 29L-42 8Z'),
    hem: new Path2D('M-95 -9Q-53 6 -20 7Q47 10 94 -11M-95 6Q-69 20 -24 24Q52 27 91 9'),
    cords: new Path2D(
      'M-20 14C-42 -3 -53 8 -46 16C-38 24 -29 11 -20 14C-33 26 -26 34 -20 30C-12 25 -19 20 -20 14C2 31 12 18 5 12C-2 5 -11 17 -20 14C-8 1 -14 -6 -21 -3C-29 0 -22 8 -20 14Z',
    ),
    button: new Path2D('M-20 3L-9 14L-20 25L-31 14Z'),
    tails: new Path2D('M-6 1Q-8 9 -16 20L-5 23L0 9L4 20L14 17Q7 8 6 1Z'),
    bands: new Path2D('M-11 16L-5 18M4 15L10 13'),
  }
}

let knot: ReturnType<typeof knotPaths> | undefined

export function drawKnotScarf(ctx: CanvasRenderingContext2D, pose: ScarfPose, layer: 'back' | 'front') {
  const art = (knot ??= knotPaths(ctx))
  const swing = place(ctx, pose)
  if (layer === 'back') {
    fill(ctx, art.lining, '#751130', '#711326')
  } else {
    fill(ctx, art.collar, art.satin, '#771121')
    fill(ctx, art.fold, '#80072884')
    stroke(ctx, art.hem, '#ffce62', 3)
    ctx.save()
    ctx.translate(-20, 25)
    ctx.rotate(swing * 0.17)
    fill(ctx, art.tails, '#df2534', '#8a1530')
    stroke(ctx, art.bands, '#ffd675', 3.4)
    ctx.restore()
    stroke(ctx, art.cords, '#790f22', 8.6)
    stroke(ctx, art.cords, '#ffcb55', 5.2)
    fill(ctx, art.button, '#ffed9d', '#a55913')
    ctx.fillStyle = '#cf1725'
    ctx.fillRect(-24, 10, 8, 8)
  }
  ctx.restore()
}

function plaidPaths() {
  return {
    lining: new Path2D('M-103 3C-113 -40 91 -48 102 -12L98 12Q5 -10 -103 15Z'),
    tail: new Path2D('M-84 -7C-113 -1 -140 -27 -168 -16L-169 16Q-154 12 -128 25Q-92 39 -74 14Z'),
    fringe: new Path2D('M-169 -12L-181 -13M-169 -4L-184 -3M-169 4L-182 8M-169 12L-179 17'),
    tailBars: new Path2D('M-156 -17L-157 15M-127 -12L-135 22M-101 -6L-111 28'),
    tailWeft: new Path2D('M-169 -1C-139 -12 -119 24 -82 6'),
    wrap: new Path2D(
      'M-103 -11Q-42 1 32 -2Q67 -4 99 -16Q109 -1 99 10Q63 32 1 32Q-67 33 -100 15Q-108 6 -103 -11Z',
    ),
    checks: new Path2D('M-88 -10L-90 20M-57 -6L-62 26M-24 -5L-28 31M10 -2V33M45 -5L48 31M78 -12L84 19'),
    weft: new Path2D('M-106 2Q-70 17 -1 14Q65 15 104 -3'),
    stitch: new Path2D('M-76 -10L-80 24M-12 -4L-14 32M57 -8L61 30'),
    wool: new Path2D(
      'M-104 -3Q-113 -21 -90 -15Q-76 -19 -63 -10Q-47 -15 -32 -7Q-17 -12 -4 -7Q13 -12 27 -8Q43 -15 60 -11Q71 -20 84 -15Q108 -27 104 -7Q93 -1 79 -4Q61 5 48 1Q31 8 13 4Q-5 10 -21 4Q-35 9 -55 2Q-69 5 -82 -2Q-96 0 -104 -3Z',
    ),
    seam: new Path2D('M-98 13Q-66 29 3 28Q65 29 96 10'),
    pom: new Path2D(
      'M-56 29Q-61 16 -49 16Q-43 7 -35 15Q-22 12 -22 25Q-15 35 -26 40Q-30 50 -40 45Q-51 50 -54 40Q-64 37 -56 29Z',
    ),
    fluff: new Path2D('M-54 34Q-46 37 -42 33Q-35 39 -23 30Q-21 37 -29 38Q-34 47 -41 41Q-50 45 -54 34Z'),
  }
}

let plaid: ReturnType<typeof plaidPaths> | undefined

export function drawPlaidScarf(ctx: CanvasRenderingContext2D, pose: ScarfPose, layer: 'back' | 'front') {
  const art = (plaid ??= plaidPaths())
  const swing = place(ctx, pose)
  if (layer === 'back') {
    fill(ctx, art.lining, '#416595', '#304968')
    liftTail(ctx, 0.2 * swing)
    stroke(ctx, art.fringe, '#506d96', 8.5)
    stroke(ctx, art.fringe, '#fffaf1', 5)
  }
  const back = layer === 'back'
  const panel = back ? art.tail : art.wrap
  fill(ctx, panel, '#e6f4ff')
  ctx.save()
  ctx.clip(panel)
  stroke(ctx, back ? art.tailBars : art.checks, '#6093ccac', 14)
  stroke(ctx, back ? art.tailWeft : art.weft, '#2e579bbe', 9)
  if (!back) stroke(ctx, art.stitch, '#bf672d', 2.5)
  ctx.restore()
  stroke(ctx, panel, '#385678', 2.4)
  if (!back) {
    stroke(ctx, art.seam, '#85b5db', 3)
    fill(ctx, art.wool, '#fffcf2', '#688cb0')
    ctx.translate(-40, 15)
    ctx.rotate(0.24 * swing)
    ctx.translate(40, -15)
    fill(ctx, art.pom, '#fffdf6', '#52799d')
    fill(ctx, art.fluff, '#b2d5ee')
  }
  ctx.restore()
}
