export interface ScarfPose {
  x: number
  y: number
  radius: number
  depth: number
  tilt: number
  tailY: number
}

export function placeScarf(ctx: CanvasRenderingContext2D, pose: ScarfPose) {
  ctx.save()
  ctx.translate(pose.x, pose.y)
  ctx.rotate(pose.tilt)
  ctx.scale(pose.radius / 100, pose.depth / 100)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  return Math.max(-1, Math.min(1, (pose.tailY + 14) / 50))
}

// 围巾和披风分别保留布尾惯性。
export class ScarfMotion {
  private time = -1
  private offset = 0
  private velocity = 0

  reset() {
    this.time = -1
    this.offset = this.velocity = 0
  }

  sample(time: number, lift: number) {
    const target = Math.max(-1, Math.min(1, lift + 0.15 * Math.sin(time * 3.1)))
    const dt = time - this.time
    // 使用阻尼弹簧的解析解，低帧率下也不会越摆越大。中断后从新姿态起步。
    if (this.time < 0 || dt < 0 || dt > 0.3) {
      this.offset = target
      this.velocity = 0
    } else if (dt > 0) {
      const delta = this.offset - target
      const decay = Math.exp(-9 * dt)
      const cos = decay * Math.cos(12 * dt)
      const sin = (decay * Math.sin(12 * dt)) / 12
      this.offset = target + delta * cos + (this.velocity + 9 * delta) * sin
      this.velocity = this.velocity * cos - (9 * this.velocity + 225 * delta) * sin
    }
    this.time = time
    return this.offset
  }
}

// 领口半宽为 100，胸前结偏向左肩，给两只前爪留出空间。
function scarfPaths() {
  return {
    lining: new Path2D('M-99 -9 C-88 -38 79 -43 98 -14 L98 6 C61 -10 -62 -6 -97 10Z'),
    collar: new Path2D(
      'M-99 -9 C-92 -18 -51 5 -19 2 C22 8 68 1 96 -16 Q104 -13 100 3 C103 17 35 31 -14 25 Q-85 23 -99 9 Q-103 -3 -99 -9Z',
    ),
    fold: new Path2D('M-98 -8 Q-87 8 -29 10 Q49 22 98 -11 C76 15 20 24 -33 18 Q-83 19 -98 -8Z'),
    hem: new Path2D('M-96 5 Q-73 19 -21 20 C26 26 82 14 96 3'),
    ends: new Path2D(
      'M-40 17 Q-45 34 -67 41 L-55 44 L-57 53 Q-32 44 -29 21 Q-28 47 -11 54 L-10 44 L1 43 Q-20 33 -19 17Z',
    ),
    bands: new Path2D('M-54 37 L-47 45 M-20 45 L-11 37'),
    knot: new Path2D('M-44 9 Q-42 -1 -30 0 Q-16 -2 -15 10 L-18 22 Q-29 29 -41 23Z'),
    clasp: new Path2D('M-30 4 Q-28 11 -21 13 Q-28 15 -30 22 Q-32 15 -39 13 Q-32 11 -30 4Z'),
  }
}

let paths: ReturnType<typeof scarfPaths> | undefined

function drawTail(ctx: CanvasRenderingContext2D, tip: number) {
  // 根部压在领口下，越靠末端起伏越大。燕尾和金线共用同一条外缘曲线。
  const bend = tip * 0.48
  const tail = new Path2D()
  tail.moveTo(-73, -5)
  tail.bezierCurveTo(-116, 6, -123, bend - 36, -158, tip - 7)
  tail.quadraticCurveTo(-177, tip + 2, -196, tip - 17)
  tail.lineTo(-189, tip + 1)
  tail.lineTo(-197, tip + 12)
  tail.quadraticCurveTo(-174, tip + 25, -150, tip + 16)
  tail.bezierCurveTo(-123, bend - 9, -105, 26, -71, 13)
  tail.closePath()
  const silk = ctx.createLinearGradient(-196, tip, -87, 0)
  silk.addColorStop(0, '#c72a1b')
  silk.addColorStop(0.38, '#f5552c')
  silk.addColorStop(0.73, '#b22016')
  silk.addColorStop(1, '#771517')
  ctx.fillStyle = silk
  ctx.fill(tail)
  ctx.lineWidth = 2.4
  ctx.strokeStyle = '#79161a'
  ctx.stroke(tail)
  ctx.clip(tail)
  ctx.strokeStyle = '#ffcf69'
  ctx.lineWidth = 3.3
  ctx.beginPath()
  ctx.moveTo(-180, tip - 12)
  ctx.lineTo(-175, tip + 25)
  ctx.moveTo(-197, tip + 7)
  ctx.quadraticCurveTo(-174, tip + 20, -151, tip + 12)
  ctx.bezierCurveTo(-123, bend - 13, -105, 22, -71, 9)
  ctx.stroke()
}

export function drawCrimsonScarf(ctx: CanvasRenderingContext2D, pose: ScarfPose, layer: 'back' | 'front') {
  const scarf = (paths ??= scarfPaths())
  placeScarf(ctx, pose)
  if (layer === 'back') {
    ctx.fillStyle = '#8b1b17'
    ctx.fill(scarf.lining)
    drawTail(ctx, pose.tailY)
  } else {
    const silk = ctx.createLinearGradient(-98, -10, 100, 7)
    silk.addColorStop(0, '#a61712')
    silk.addColorStop(0.28, '#f13e1d')
    silk.addColorStop(0.52, '#c32317')
    silk.addColorStop(0.8, '#f65328')
    silk.addColorStop(1, '#ad1d14')
    ctx.fillStyle = silk
    ctx.fill(scarf.collar)
    ctx.lineWidth = 2.4
    ctx.strokeStyle = '#821711'
    ctx.stroke(scarf.collar)
    ctx.fillStyle = '#86101775'
    ctx.fill(scarf.fold)
    ctx.fillStyle = '#d7301b'
    ctx.fill(scarf.ends)
    ctx.stroke(scarf.ends)
    ctx.strokeStyle = '#ffd275'
    ctx.lineWidth = 3.2
    ctx.stroke(scarf.hem)
    ctx.stroke(scarf.bands)
    ctx.fillStyle = '#fa502b'
    ctx.fill(scarf.knot)
    ctx.strokeStyle = '#951815'
    ctx.lineWidth = 2.6
    ctx.stroke(scarf.knot)
    ctx.fillStyle = '#ffdf83'
    ctx.fill(scarf.clasp)
  }
  ctx.restore()
}
