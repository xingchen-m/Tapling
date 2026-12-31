export interface HatPose {
  x: number
  y: number
  radius: number
  tilt: number
  swing: number
  secondary?: number
}

export function placeHat(ctx: CanvasRenderingContext2D, pose: HatPose) {
  ctx.save()
  ctx.translate(pose.x, pose.y)
  ctx.rotate(pose.tilt)
  ctx.scale(pose.radius / 100, pose.radius / 100)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
}

// 斗笠以檐口中心为原点、半径为 100。首次佩戴或绘制衣橱缩略图时才创建路径。
function bambooPaths() {
  const ribs = new Path2D()
  const weave = new Path2D()
  for (let i = -6; i <= 6; i++) {
    const x = 102 * Math.sin(i * 0.2)
    ribs.moveTo(0, -57)
    ribs.quadraticCurveTo(x * 0.5, -28, x, 1)
  }
  for (let i = 1; i <= 7; i++) {
    const y = -52 + i * 6.4
    const width = 100 + y * 1.4
    weave.moveTo(-width, y)
    weave.quadraticCurveTo(0, y - width * 0.15, width, y)
  }
  return {
    ribs,
    weave,
    underside: new Path2D('M-100 0 C-93 -15 93 -15 100 0 C98 19 -98 19 -100 0Z'),
    crown: new Path2D(
      'M-100 0 C-68 -14 -25 -47 -7 -55 Q0 -59 7 -55 C25 -47 68 -14 100 0 C69 -12 -69 -12 -100 0Z',
    ),
    rim: new Path2D('M-100 0 C-69 -12 69 -12 100 0'),
    knot: new Path2D('M-19 -48 Q-10 -52 -6 -56 Q0 -59 6 -56 Q10 -52 19 -48 Q0 -52 -19 -48Z'),
    tassel: new Path2D('M-3 11 Q-4 25 -11 33 Q-7 34 -4 34 L-1 27 L-2 35 Q4 35 7 33 Q3 25 3 11Z'),
  }
}

let paths: ReturnType<typeof bambooPaths> | undefined

// 后檐先画，帽身和流苏随后盖住头顶。两次都在本体局部坐标中绘制，沿用相同的镜像和裁切。
export function drawBambooHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: 'back' | 'front') {
  const hat = (paths ??= bambooPaths())
  placeHat(ctx, pose)
  if (layer === 'back') {
    const lining = ctx.createLinearGradient(-100, 0, 100, 0)
    lining.addColorStop(0, '#ac6e34')
    lining.addColorStop(0.48, '#482813')
    lining.addColorStop(1, '#99602c')
    ctx.fillStyle = lining
    ctx.fill(hat.underside)
    ctx.strokeStyle = '#683d1d'
    ctx.lineWidth = 2.4
    ctx.stroke(hat.underside)
  } else {
    const bamboo = ctx.createLinearGradient(-83, -17, 90, -5)
    bamboo.addColorStop(0, '#d99943')
    bamboo.addColorStop(0.36, '#ffe2a0')
    bamboo.addColorStop(0.62, '#eab559')
    bamboo.addColorStop(1, '#b96f28')
    ctx.fillStyle = bamboo
    ctx.fill(hat.crown)
    ctx.save()
    ctx.clip(hat.crown)
    ctx.strokeStyle = '#9250205c'
    ctx.lineWidth = 1.1
    ctx.stroke(hat.weave)
    ctx.strokeStyle = '#92502096'
    ctx.lineWidth = 1.65
    ctx.stroke(hat.ribs)
    ctx.translate(-1.4, 0)
    ctx.strokeStyle = '#fff2bd9c'
    ctx.stroke(hat.ribs)
    ctx.restore()
    ctx.strokeStyle = '#814719'
    ctx.lineWidth = 2.3
    ctx.stroke(hat.crown)
    ctx.lineWidth = 4.8
    ctx.stroke(hat.rim)
    ctx.strokeStyle = '#f7c96c'
    ctx.lineWidth = 2.3
    ctx.stroke(hat.rim)
    ctx.fillStyle = '#b63113'
    ctx.fill(hat.knot)

    // 绳结随檐口转动，流苏单独垂下，疾游时向身后飘。
    ctx.translate(-79, -5)
    ctx.rotate(pose.swing - pose.tilt)
    ctx.fillStyle = '#da371b'
    ctx.fill(hat.tassel)
    ctx.strokeStyle = '#8a2715'
    ctx.lineWidth = 1.6
    ctx.stroke(hat.tassel)
    ctx.beginPath()
    ctx.arc(0, 2, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#ffdb74'
    ctx.beginPath()
    ctx.arc(-1.6, 0, 1.6, 0, Math.PI * 2)
    ctx.roundRect(-4.5, 7, 9, 5, 2)
    ctx.fill()
  }
  ctx.restore()
}
