import type { CapePose } from './cape'

const sides = [-1, 1] as const

function place(ctx: CanvasRenderingContext2D, pose: CapePose) {
  ctx.save()
  ctx.translate(pose.x, pose.y)
  ctx.rotate(pose.tilt)
  ctx.scale(pose.radius / 100, pose.depth / 100)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  return Math.max(-1, Math.min(1, pose.flutter))
}

function drape(ctx: CanvasRenderingContext2D, side: number, lift: number, flying = false) {
  const spread = flying ? (side > 0 ? 1.36 : 0.78) : 1.26
  ctx.transform(side * spread, lift, 0, flying ? 0.85 : 1.12, 0, 56 * lift - 18)
}

function stroke(ctx: CanvasRenderingContext2D, path: Path2D, color: string, width: number) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke(path)
}

function brocadePaths(ctx: CanvasRenderingContext2D) {
  const velvet = ctx.createLinearGradient(0, -15, 0, 82)
  velvet.addColorStop(0, '#ef422a')
  velvet.addColorStop(0.4, '#b40f27')
  velvet.addColorStop(0.85, '#780e2d')
  velvet.addColorStop(1, '#540e29')
  const braid = ctx.createLinearGradient(-165, 38, -4, 8)
  braid.addColorStop(0, '#de8a26')
  braid.addColorStop(0.28, '#fff2a1')
  braid.addColorStop(0.63, '#e39b28')
  braid.addColorStop(1, '#ffdb64')
  return {
    velvet,
    braid,
    train: new Path2D('M1 -6Q-67 -29 -102 -5C-134 22 -144 47 -176 53Q-148 76 -101 70L-108 89Q-49 98 1 70Z'),
    pleats: new Path2D('M-92 7Q-122 52 -166 55Q-115 72 -92 7M-60 8L-94 82Q-60 87 -60 8'),
    border: new Path2D('M-165 55Q-138 71 -94 64L-101 84Q-49 92 0 65'),
    cloud: new Path2D(
      'M-136 47Q-119 53 -115 37C-110 22 -93 27 -99 38Q-106 46 -108 37M-94 54Q-79 42 -76 19M-73 67L-48 48L-31 59L-47 69L-55 63',
    ),
    shoulder: new Path2D(
      'M1 8Q-44 10 -78 -8Q-106 -19 -123 3L-145 24Q-120 38 -98 31L-107 42Q-70 44 -54 24Q-28 36 1 36Z',
    ),
    satin: new Path2D('M-125 12Q-101 -15 -80 -2Q-38 17 -12 13Q-51 24 -83 6Q-104 -5 -125 12Z'),
    trim: new Path2D('M-137 23Q-113 31 -89 24L-96 37Q-70 35 -55 18Q-23 31 0 30'),
    curl: new Path2D('M-117 18Q-105 20 -100 11C-92 1 -76 13 -88 17Q-94 18 -92 13M-77 21L-69 16'),
    buckle: new Path2D('M15 10L25 17L31 25L24 34L15 40L5 34L-1 25L5 16Z'),
    ruby: new Path2D('M15 15L25 25L15 35L5 25Z'),
    glint: new Path2D('M14 18L18 22L9 25Z'),
  }
}

let brocade: ReturnType<typeof brocadePaths> | undefined

export function drawBrocadeCape(ctx: CanvasRenderingContext2D, pose: CapePose, layer: 'back' | 'front') {
  const art = (brocade ??= brocadePaths(ctx))
  const wind = place(ctx, pose)
  const back = layer === 'back'
  for (const side of sides) {
    ctx.save()
    if (back) drape(ctx, side, wind * (side > 0 ? 0.11 : 0.08), pose.flying)
    else ctx.scale(side, 1)
    const panel = back ? art.train : art.shoulder
    ctx.fillStyle = art.velvet
    ctx.fill(panel)
    stroke(ctx, panel, '#620f25', 2.7)
    ctx.fillStyle = back ? '#ff604769' : '#ff92648c'
    ctx.fill(back ? art.pleats : art.satin)
    const hem = back ? art.border : art.trim
    ctx.strokeStyle = art.braid
    ctx.lineWidth = back ? 7 : 5
    ctx.stroke(hem)
    ctx.lineWidth = 3.3
    ctx.stroke(back ? art.cloud : art.curl)
    ctx.restore()
  }
  if (!back) {
    ctx.fillStyle = '#ffda70'
    ctx.fill(art.buckle)
    stroke(ctx, art.buckle, '#842518', 2.3)
    ctx.fillStyle = '#c5102c'
    ctx.fill(art.ruby)
    ctx.fillStyle = '#ffca9e'
    ctx.fill(art.glint)
  }
  ctx.restore()
}

function moonPaths(ctx: CanvasRenderingContext2D) {
  const gauze = ctx.createLinearGradient(-166, 48, -46, -2)
  gauze.addColorStop(0, '#a0c8ffae')
  gauze.addColorStop(0.45, '#958ad4c2')
  gauze.addColorStop(0.76, '#546bbbba')
  gauze.addColorStop(1, '#3e528f8c')
  const veil = ctx.createLinearGradient(-94, -8, -110, 62)
  veil.addColorStop(0, '#edfaffee')
  veil.addColorStop(0.5, '#9cc7f5cb')
  veil.addColorStop(1, '#8383d588')
  return {
    gauze,
    veil,
    train: new Path2D('M0 0Q-85 -27 -116 15Q-141 50 -173 28Q-170 70 -111 69Q-95 98 -53 80Q-20 96 0 74Z'),
    edge: new Path2D('M-166 37Q-152 68 -108 64Q-94 93 -52 75Q-22 90 -1 69'),
    silk: new Path2D('M0 2Q-56 -29 -96 -6C-122 7 -150 26 -182 -9C-172 37 -129 55 -92 35Q-57 19 -26 52L0 62Z'),
    ripple: new Path2D('M-172 5C-156 39 -119 35 -95 23Q-64 6 -35 34'),
    shoulder: new Path2D(
      'M0 8Q-53 10 -81 -6C-113 -22 -115 13 -133 17Q-105 47 -77 25Q-49 45 -26 33Q-11 39 0 34Z',
    ),
    seam: new Path2D('M-125 18Q-105 40 -77 19Q-45 40 -26 28Q-8 36 0 30'),
    star: new Path2D('M0 -11Q1 -2 8 0Q1 2 0 11Q-1 2 -8 0Q-1 -2 0 -11Z'),
    moon: new Path2D('M12 9C-10 14 0 49 24 38Q32 34 33 24C22 36 4 24 12 9Z'),
  }
}

let moon: ReturnType<typeof moonPaths> | undefined

export function drawMoonCape(ctx: CanvasRenderingContext2D, pose: CapePose, layer: 'back' | 'front') {
  const art = (moon ??= moonPaths(ctx))
  const wind = place(ctx, pose)
  for (const side of sides) {
    ctx.save()
    if (layer === 'back') {
      const lift = wind * (side > 0 ? 0.21 : 0.16)
      ctx.save()
      drape(ctx, side, lift * 0.58, pose.flying)
      ctx.fillStyle = art.gauze
      ctx.fill(art.train)
      stroke(ctx, art.train, '#455688ae', 2.4)
      stroke(ctx, art.edge, '#effcffdf', 3.2)
      ctx.restore()
      drape(ctx, side, lift, pose.flying)
      ctx.fillStyle = art.veil
      ctx.fill(art.silk)
      stroke(ctx, art.silk, '#6786bea6', 2.3)
      stroke(ctx, art.ripple, '#ffffffad', 3.5)
      ctx.translate(-140, 23)
    } else {
      ctx.scale(side, 1)
      ctx.fillStyle = art.veil
      ctx.fill(art.shoulder)
      stroke(ctx, art.shoulder, '#475f99', 2.6)
      stroke(ctx, art.seam, '#f3fbff', 3)
      ctx.translate(-103, 11)
    }
    ctx.fillStyle = '#fffdeb'
    ctx.fill(art.star)
    ctx.translate(15, 6)
    ctx.scale(0.45, 0.45)
    ctx.fill(art.star)
    ctx.restore()
  }
  if (layer === 'front') {
    ctx.fillStyle = '#ffefa9'
    ctx.fill(art.moon)
    stroke(ctx, art.moon, '#665d93', 2.1)
    ctx.translate(22, 16)
    ctx.scale(0.78, 0.78)
    ctx.fillStyle = '#fffdf1'
    ctx.fill(art.star)
  }
  ctx.restore()
}
