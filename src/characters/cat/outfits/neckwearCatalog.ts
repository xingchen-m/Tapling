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

function dye(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, ...stops: string[]) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1)
  stops.forEach((c, i) => g.addColorStop(i / Math.max(1, stops.length - 1), c))
  return g
}

function fillPath(ctx: CanvasRenderingContext2D, d: string, fill: string | CanvasGradient, edge?: string, lw = 3) {
  const p = new Path2D(d)
  ctx.fillStyle = fill
  ctx.fill(p)
  if (edge) {
    ctx.strokeStyle = edge
    ctx.lineWidth = lw
    ctx.stroke(p)
  }
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string | CanvasGradient, edge?: string, lw = 2.6) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  if (edge) {
    ctx.strokeStyle = edge
    ctx.lineWidth = lw
    ctx.stroke()
  }
}

// 1. 金铃铛红项圈（橘猫 / 英短经典）
export function drawBellCollar(ctx: CanvasRenderingContext2D, pose: ScarfPose, layer: 'back' | 'front') {
  const swing = place(ctx, pose)
  const edge = '#6e141c'
  if (layer === 'back') {
    fillPath(ctx, 'M-96 -8 C-72 -32 72 -32 96 -8', '#9c1b26', edge, 6)
  } else {
    const strap = dye(ctx, -98, -10, 98, 12, '#b51828', '#ff4757', '#d92130', '#961220')
    fillPath(ctx, 'M-98 -10 Q0 18 98 -10 L96 4 Q0 32 -96 4 Z', strap, edge, 3.2)
    // 金边缝线
    ctx.beginPath()
    ctx.moveTo(-90, -2)
    ctx.quadraticCurveTo(0, 24, 90, -2)
    ctx.strokeStyle = '#ffdf8580'
    ctx.lineWidth = 2.4
    ctx.stroke()
    // 弹性摆动金铃铛
    ctx.save()
    ctx.translate(0, 18)
    // 领圈随桌面透视压扁，铃铛垂下后仍为圆形。
    ctx.scale(pose.depth / pose.radius, 1)
    ctx.rotate(swing * 0.24)
    const gold = dye(ctx, -18, 0, 18, 34, '#fff7b5', '#ffd147', '#d48215')
    circle(ctx, 0, 17, 17.5, gold, '#7d4a14', 3.2)
    ctx.strokeStyle = '#8f5212'
    ctx.lineWidth = 3.2
    ctx.beginPath()
    ctx.moveTo(-16.5, 19)
    ctx.quadraticCurveTo(0, 25, 16.5, 19)
    ctx.stroke()
    circle(ctx, 0, 26, 4.4, '#5e2e0a')
    ctx.fillStyle = '#5e2e0a'
    ctx.fillRect(-1.5, 25, 3, 8)
    circle(ctx, -6, 10, 4.6, 'rgba(255,255,255,0.85)')
    ctx.restore()
  }
  ctx.restore()
}

// 2. 暴富大佬粗金链
export function drawGoldChain(ctx: CanvasRenderingContext2D, pose: ScarfPose, layer: 'back' | 'front') {
  const swing = place(ctx, pose)
  const edge = '#75440e'
  if (layer === 'back') {
    ctx.beginPath()
    ctx.moveTo(-94, -10)
    ctx.quadraticCurveTo(0, -30, 94, -10)
    ctx.strokeStyle = '#b87216'
    ctx.lineWidth = 9
    ctx.stroke()
  } else {
    const gold = dye(ctx, -80, -8, 80, 36, '#d98a1c', '#fff099', '#ffc738', '#cf7f14', '#ffe985')
    // 一环扣一环的大金链
    for (let i = -5; i <= 5; i++) {
      const t = i / 5
      const x = t * 88
      const y = -6 + (1 - t * t) * 28
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(-t * 0.45)
      ctx.beginPath()
      ctx.ellipse(0, 0, 12.5, 7.5, 0, 0, Math.PI * 2)
      ctx.strokeStyle = edge
      ctx.lineWidth = 9.5
      ctx.stroke()
      ctx.strokeStyle = gold
      ctx.lineWidth = 5.5
      ctx.stroke()
      ctx.restore()
    }
    // 正中闪亮大金坠（¥/$ 风星芒）
    ctx.save()
    ctx.translate(0, 26)
    ctx.scale(pose.depth / pose.radius, 1)
    ctx.rotate(swing * 0.16)
    circle(ctx, 0, 13, 14, gold, edge, 3)
    circle(ctx, 0, 13, 9.5, '#ffcf3d', '#a66212', 1.6)
    circle(ctx, -4, 8, 3, '#ffffff')
    ctx.restore()
  }
  ctx.restore()
}

// 3. 职场/学院斜纹领带
export function drawTie(ctx: CanvasRenderingContext2D, pose: ScarfPose, layer: 'back' | 'front') {
  const swing = place(ctx, pose)
  const edge = '#1e273d'
  if (layer === 'back') {
    fillPath(ctx, 'M-96 -8 Q0 -28 96 -8', '#2a3759', edge, 5)
  } else {
    // 衬衫小翻领
    fillPath(ctx, 'M-94 -12 L0 6 L-36 22 Q-78 12 -94 -12 Z', '#ffffff', '#69728a', 2.8)
    fillPath(ctx, 'M94 -12 L0 6 L36 22 Q78 12 94 -12 Z', '#f4f6fa', '#69728a', 2.8)
    // 摆动红蓝斜纹领带
    ctx.save()
    ctx.translate(0, 10)
    ctx.rotate(swing * 0.18)
    const tie = dye(ctx, -18, 0, 18, 48, '#2d4b8c', '#1e305c')
    fillPath(ctx, 'M-8 6 L8 6 L16 38 L0 52 L-16 38 Z', tie, edge, 3)
    // 斜纹条
    ctx.strokeStyle = '#ff5964'
    ctx.lineWidth = 4.2
    ctx.beginPath()
    ctx.moveTo(-10, 18)
    ctx.lineTo(10, 12)
    ctx.moveTo(-13, 30)
    ctx.lineTo(13, 24)
    ctx.moveTo(-9, 41)
    ctx.lineTo(9, 36)
    ctx.stroke()
    // 领带结
    fillPath(ctx, 'M-11 -4 L11 -4 L8 10 L-8 10 Z', '#e63946', edge, 2.8)
    ctx.restore()
  }
  ctx.restore()
}

// 4. 精致大红蝴蝶结
export function drawBowtie(ctx: CanvasRenderingContext2D, pose: ScarfPose, layer: 'back' | 'front') {
  const swing = place(ctx, pose)
  const edge = '#6e162c'
  if (layer === 'back') {
    fillPath(ctx, 'M-96 -8 Q0 -26 96 -8', '#a31c3c', edge, 5)
  } else {
    const silk = dye(ctx, -56, -8, 56, 36, '#ff6e89', '#e62e58', '#b0173a')
    // 细项圈带
    fillPath(ctx, 'M-96 -10 Q0 12 96 -10 L96 1 Q0 23 -96 1 Z', silk, edge, 2.8)
    // 蝴蝶结本体
    ctx.save()
    ctx.translate(0, 14)
    ctx.rotate(swing * 0.1)
    // 两条垂带
    fillPath(ctx, 'M-10 8 L-26 38 L-10 34 L-4 42 L2 10 Z', '#c92249', edge, 2.6)
    fillPath(ctx, 'M10 8 L26 38 L10 34 L4 42 L-2 10 Z', '#c92249', edge, 2.6)
    // 左右鼓鼓翼片
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      fillPath(ctx, 'M0 0 C22 -24 52 -20 50 4 C52 24 22 26 0 8 Z', silk, edge, 3.2)
      ctx.strokeStyle = '#ffadc0aa'
      ctx.lineWidth = 2.8
      ctx.beginPath()
      ctx.moveTo(12, 0)
      ctx.quadraticCurveTo(28, -10, 40, -2)
      ctx.stroke()
      ctx.restore()
    }
    // 中心结扣
    fillPath(ctx, 'M-10 -8 Q0 -12 10 -8 L10 10 Q0 14 -10 10 Z', '#ff5479', edge, 3)
    circle(ctx, -3, -2, 3, 'rgba(255,255,255,0.65)')
    ctx.restore()
  }
  ctx.restore()
}

// 5. 赛博发光颈环（Choker）
export function drawChoker(ctx: CanvasRenderingContext2D, pose: ScarfPose, layer: 'back' | 'front') {
  const swing = place(ctx, pose)
  const edge = '#161424'
  if (layer === 'back') {
    fillPath(ctx, 'M-96 -8 Q0 -26 96 -8', '#221e33', edge, 6)
  } else {
    const band = dye(ctx, -96, -10, 96, 14, '#453e63', '#231f36', '#453e63')
    fillPath(ctx, 'M-96 -10 Q0 16 96 -10 L96 4 Q0 30 -96 4 Z', band, edge, 3.2)
    // 霓虹青粉灯带
    const neon = dye(ctx, -92, 0, 92, 0, '#3df2ff', '#a870ff', '#ff59b8')
    ctx.beginPath()
    ctx.moveTo(-90, -2)
    ctx.quadraticCurveTo(0, 22, 90, -2)
    ctx.strokeStyle = neon
    ctx.lineWidth = 4
    ctx.stroke()
    // 中心银环与小爱心吊坠
    ctx.save()
    ctx.translate(0, 16)
    ctx.rotate(swing * 0.2)
    circle(ctx, 0, 8, 9, 'none', '#dfe8ff', 3.4)
    fillPath(
      ctx,
      'M0 24 C-10 16 -12 8 -6 6 C-2 5 0 9 0 9 C0 9 2 5 6 6 C12 8 10 16 0 24 Z',
      '#ff66b8',
      '#59143d',
      2,
    )
    ctx.restore()
  }
  ctx.restore()
}
