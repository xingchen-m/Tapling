export interface CapePose {
  x: number
  y: number
  radius: number
  depth: number
  tilt: number
  flutter: number
  flying?: boolean
  thrust?: number
}

export function placeCape(ctx: CanvasRenderingContext2D, pose: CapePose) {
  ctx.save()
  ctx.translate(pose.x, pose.y)
  ctx.rotate(pose.tilt)
  ctx.scale(pose.radius / 100, pose.depth / 100)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  return Math.max(-1, Math.min(1, pose.flutter))
}

// 单侧羽片以领口为原点。后摆随风展开，肩片和玉扣始终缝在领口上。
function capePaths() {
  return {
    mantle: new Path2D(
      'M2 -7 Q-76 -30 -107 0 Q-134 28 -174 15 Q-163 46 -128 48 Q-139 57 -153 58 Q-130 81 -88 67 Q-50 99 2 81Z',
    ),
    plumage: new Path2D(
      'M-94 3 Q-126 37 -160 25 Q-122 55 -94 3 M-49 23 Q-83 61 -134 61 Q-80 79 -49 23 M-6 20 Q-49 67 -79 66 Q-40 85 -6 20',
    ),
    border: new Path2D('M-164 25 Q-146 46 -118 44 Q-128 55 -144 60 Q-117 75 -86 62 Q-54 92 0 76'),
    shoulder: new Path2D(
      'M1 7 C-45 10 -72 -15 -95 -10 Q-111 -9 -122 7 L-106 8 Q-112 21 -132 25 Q-115 39 -91 30 L-104 43 Q-77 45 -60 23 Q-28 35 1 34Z',
    ),
    ridge: new Path2D('M-113 3 Q-99 -11 -78 -3 Q-36 12 -4 12 Q-57 18 -88 4 Q-99 -1 -113 3Z'),
    piping: new Path2D('M-123 25 Q-98 30 -79 17 M-94 39 Q-75 36 -62 18 Q-23 31 0 29'),
    clasp: new Path2D('M4 9 Q10 18 19 24 Q11 36 4 41 Q-4 36 -11 24 Q-2 18 4 9Z'),
    jade: new Path2D('M4 16 L12 24 Q11 31 4 34 Q-3 31 -4 24Z'),
  }
}

let paths: ReturnType<typeof capePaths> | undefined

export function drawTealCape(ctx: CanvasRenderingContext2D, pose: CapePose, layer: 'back' | 'front') {
  const cape = (paths ??= capePaths())
  placeCape(ctx, pose)
  const back = layer === 'back'
  const silk = ctx.createLinearGradient(0, -10, 0, back ? 80 : 44)
  silk.addColorStop(0, back ? '#1c9381' : '#62d2b9')
  silk.addColorStop(0.5, back ? '#12645f' : '#148579')
  silk.addColorStop(1, '#073c47')
  for (const side of [-1, 1]) {
    ctx.save()
    if (back) {
      const span = pose.flying ? (side > 0 ? 1.38 : 0.76) : 1.24
      const lift = pose.flutter * (side > 0 ? 0.18 : 0.12)
      ctx.transform(side * span, lift, 0, pose.flying ? 0.85 : 1.12, 0, 56 * lift - 18)
    } else ctx.scale(side, 1)
    const panel = back ? cape.mantle : cape.shoulder
    ctx.fillStyle = silk
    ctx.fill(panel)
    ctx.strokeStyle = '#103e44'
    ctx.lineWidth = 2.5
    ctx.stroke(panel)
    ctx.fillStyle = back ? '#5dc4ac91' : '#adf2d8a8'
    ctx.fill(back ? cape.plumage : cape.ridge)
    ctx.strokeStyle = '#f4cf77'
    ctx.lineWidth = 2.8
    ctx.stroke(back ? cape.border : cape.piping)
    ctx.restore()
  }
  if (!back) {
    ctx.fillStyle = '#ffdb7e'
    ctx.fill(cape.clasp)
    ctx.strokeStyle = '#744922'
    ctx.lineWidth = 2
    ctx.stroke(cape.clasp)
    ctx.fillStyle = '#096356'
    ctx.fill(cape.jade)
    ctx.fillStyle = '#c4ffe5'
    ctx.beginPath()
    ctx.arc(2, 23, 2.7, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}
