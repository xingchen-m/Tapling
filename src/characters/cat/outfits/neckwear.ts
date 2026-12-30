import type { ScarfPose } from './scarf'

// 沿用围巾的领口半宽 100。宿主已对布尾做过弹簧积分，短挂坠只取一小段摆幅。
function place(ctx: CanvasRenderingContext2D, pose: ScarfPose) {
  ctx.save()
  ctx.translate(pose.x, pose.y)
  ctx.rotate(pose.tilt)
  ctx.scale(pose.radius / 100, pose.depth / 100)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  return Math.max(-1, Math.min(1, (pose.tailY + 14) / 50))
}

// 布尾缝在左肩 x = -80 处，剪切后缝合线保持不动。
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

// 纹样和渐变使用衣物局部坐标，首次穿戴或绘制缩略图时再创建。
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

function osmanthusPaths(ctx: CanvasRenderingContext2D) {
  const silk = ctx.createLinearGradient(0, -13, 0, 26)
  silk.addColorStop(0, '#f3981d')
  silk.addColorStop(0.44, '#ffde75')
  silk.addColorStop(1, '#df700e')
  return {
    silk,
    lining: new Path2D('M-98 0C-90 -33 86 -39 99 -7L94 1C70 -14 -68 -13 -95 8Z'),
    ribbon: new Path2D('M-78 -3C-125 9 -130 -46 -171 -15Q-185 -6 -197 -11L-186 5C-142 -8 -139 34 -77 12Z'),
    edge: new Path2D('M-186 0C-144 -15 -133 30 -82 8'),
    streamer: new Path2D('M-84 -2Q-124 34 -146 17Q-169 6 -184 25C-146 11 -145 59 -82 12Z'),
    band: new Path2D('M-99 -9Q-38 15 98 -13L100 1Q5 35 -100 8Z'),
    gleam: new Path2D('M-95 -3Q-27 18 96 -7'),
    leaves: new Path2D(
      'M-35 9Q-48 -9 -69 2Q-57 18 -35 9M-33 14Q-57 8 -63 31Q-38 31 -33 14M-33 14Q-17 -7 2 1Q-13 20 -33 14',
    ),
    petals: new Path2D('M0 -7C-13 -24 -24 -6 -8 0C-25 12 -7 25 0 8C10 25 25 9 8 0C24 -10 10 -25 0 -7Z'),
    heart: new Path2D('M0 -6L5 -1L1 5L-5 1Z'),
    tassel: new Path2D('M-4 2L4 2Q4 17 11 31L3 34L0 24L-1 35L-11 30Q-4 16 -4 2Z'),
    threads: new Path2D('M-5 8L5 8M-1 13L-5 28M2 14L6 27'),
  }
}

let osmanthus: ReturnType<typeof osmanthusPaths> | undefined

export function drawOsmanthusScarf(ctx: CanvasRenderingContext2D, pose: ScarfPose, layer: 'back' | 'front') {
  const art = (osmanthus ??= osmanthusPaths(ctx))
  const swing = place(ctx, pose)
  if (layer === 'back') {
    fill(ctx, art.lining, '#ae5515')
    // 轻薄的长带比短带扬得更高。
    ctx.save()
    liftTail(ctx, 0.18 * swing)
    fill(ctx, art.streamer, '#ed861d', '#ad4713')
    ctx.restore()
    liftTail(ctx, 0.32 * swing)
    fill(ctx, art.ribbon, art.silk, '#af5416')
    stroke(ctx, art.edge, '#fff1a1', 3)
  } else {
    fill(ctx, art.band, art.silk, '#b55911')
    stroke(ctx, art.gleam, '#fff4bc', 3)
    fill(ctx, art.leaves, '#608346', '#365c3f')
    ctx.save()
    ctx.translate(-33, 16)
    ctx.rotate(0.12 + swing * 0.32)
    fill(ctx, art.tassel, '#ffac29', '#c05b0e')
    stroke(ctx, art.threads, '#ffed92', 2.8)
    ctx.restore()
    ctx.translate(-34, 9)
    fill(ctx, art.petals, '#fff3a0', '#d77414')
    fill(ctx, art.heart, '#ee7914')
    ctx.translate(17, 10)
    ctx.scale(0.61, 0.61)
    ctx.rotate(0.58)
    fill(ctx, art.petals, '#ffcf40', '#b55613')
    fill(ctx, art.heart, '#fff5ad')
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
  // 格纹随围巾弧度弯曲。经纬各绘一次，在交点叠出更深的蓝格。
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

function sealPaths(ctx: CanvasRenderingContext2D) {
  const jade = ctx.createLinearGradient(-14, 10, 12, 37)
  jade.addColorStop(0, '#55bd9c')
  jade.addColorStop(0.27, '#134c47')
  jade.addColorStop(0.72, '#10232c')
  jade.addColorStop(1, '#277d67')
  return {
    jade,
    behind: new Path2D('M-98 -6C-71 -31 70 -36 98 -11'),
    cord: new Path2D('M-98 -6Q-68 4 -31 9Q50 5 98 -11'),
    beads: new Path2D('M-64 3L-58 4M13 6L19 5'),
    loop: new Path2D('M-6 11C-15 -3 14 -5 6 11Z'),
    block: new Path2D('M-15 9H15Q19 9 19 13V36Q19 40 15 40H-15Q-19 40 -19 36V13Q-19 9 -15 9Z'),
    facet: new Path2D('M-15 13H12L4 17L-11 19L-15 28Z'),
    carving: new Path2D('M-10 31V21H-5V28H0V17H10V22H5V31H11'),
    base: new Path2D('M-17 35H17V40Q17 42 13 42H-13Q-17 42 -17 40Z'),
  }
}

let seal: ReturnType<typeof sealPaths> | undefined

export function drawSealPendant(ctx: CanvasRenderingContext2D, pose: ScarfPose, layer: 'back' | 'front') {
  const art = (seal ??= sealPaths(ctx))
  const swing = place(ctx, pose)
  const cord = layer === 'back' ? art.behind : art.cord
  stroke(ctx, cord, '#70192a', 8)
  stroke(ctx, cord, '#f34227', 4.7)
  if (layer === 'front') {
    stroke(ctx, art.beads, '#71461c', 12)
    stroke(ctx, art.beads, '#fbd275', 8.5)
    // 朱绳两端贴颈，只有穿孔以下的印身绕绳结轻摆，避开披风正中的领扣。
    ctx.translate(-31, 8)
    ctx.rotate(-0.08 + 0.16 * swing)
    stroke(ctx, art.loop, '#713e1b', 7)
    stroke(ctx, art.loop, '#ffda79', 4)
    fill(ctx, art.block, art.jade)
    stroke(ctx, art.block, '#082c34', 5)
    stroke(ctx, art.block, '#ecd391', 2)
    fill(ctx, art.facet, '#a9ffe783')
    stroke(ctx, art.carving, '#ffe8a6', 3)
    fill(ctx, art.base, '#e83b28', '#912320')
  }
  ctx.restore()
}
