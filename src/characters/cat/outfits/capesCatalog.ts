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

function dye(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  ...stops: string[]
) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1)
  stops.forEach((c, i) => g.addColorStop(i / Math.max(1, stops.length - 1), c))
  return g
}

function fillPath(
  ctx: CanvasRenderingContext2D,
  d: string,
  fill: string | CanvasGradient,
  edge?: string,
  lw = 3,
) {
  const p = new Path2D(d)
  ctx.fillStyle = fill
  ctx.fill(p)
  if (edge) {
    ctx.strokeStyle = edge
    ctx.lineWidth = lw
    ctx.stroke(p)
  }
}

// 1. 皇家红绒毛领披风（国王 & 圣诞）
export function drawRoyalCape(ctx: CanvasRenderingContext2D, pose: CapePose, layer: 'back' | 'front') {
  const wind = place(ctx, pose)
  const edge = '#5c0e22'
  const back = layer === 'back'
  const velvet = dye(ctx, 0, -44, 0, 96, '#f73b4f', '#bd122e', '#6e0a24')
  if (back) {
    for (const side of sides) {
      ctx.save()
      ctx.transform(side, wind * 0.12, 0, 1, 0, 48 * wind * 0.12)
      fillPath(
        ctx,
        'M0 -24 Q-88 -52 -148 -24 Q-192 4 -216 54 Q-168 88 -92 84 Q-32 100 0 84 Z',
        velvet,
        edge,
        3.4,
      )
      fillPath(ctx, 'M-104 -10 Q-148 34 -198 52 Q-142 74 -104 -10 Z', '#ff7b8870')
      // 下摆雪白厚毛边
      fillPath(
        ctx,
        'M-212 52 Q-166 86 -92 82 Q-32 98 0 82 L0 96 Q-36 112 -96 96 Q-174 100 -218 64 Z',
        '#fffdf7',
        '#8f7d86',
        2.8,
      )
      ctx.restore()
    }
  } else {
    // 软萌雪白貂绒高领（带经典黑斑点）
    const ermine = dye(ctx, -118, -14, 118, 34, '#ffffff', '#f5eff2', '#e0d5db')
    fillPath(
      ctx,
      'M-118 8 Q-98 -18 -64 -8 Q-32 -18 0 -6 Q32 -18 64 -8 Q98 -18 118 8 Q104 34 72 28 Q38 42 0 34 Q-38 42 -72 28 Q-104 34 -118 8 Z',
      ermine,
      '#6b5a63',
      3,
    )
    ctx.fillStyle = '#2d242e'
    for (const [x, y] of [
      [-72, 10],
      [-34, 18],
      [34, 18],
      [72, 10],
    ]) {
      ctx.beginPath()
      ctx.ellipse(x, y, 4.5, 8.5, 0.1, 0, Math.PI * 2)
      ctx.fill()
    }
    // 金边宝石领扣
    fillPath(ctx, 'M0 4 L17 17 L0 32 L-17 17 Z', '#ffdc6b', '#7d4a14', 2.8)
    fillPath(ctx, 'M0 10 L10 17 L0 26 L-10 17 Z', '#d91f38')
  }
  ctx.restore()
}

// 2. Nyan 彩虹糖霜拖尾披风
export function drawRainbowCape(ctx: CanvasRenderingContext2D, pose: CapePose, layer: 'back' | 'front') {
  const wind = place(ctx, pose)
  const stripes = ['#ff6b8b', '#ffb042', '#ffe85e', '#62e09d', '#5eb6ff', '#b382ff']
  if (layer === 'back') {
    for (const side of sides) {
      ctx.save()
      ctx.transform(side, wind * 0.16, 0, 1, 0, 42 * wind * 0.16)
      const clip = new Path2D('M0 -28 Q-82 -52 -152 -32 Q-204 -18 -228 18 Q-208 72 -156 68 Q-88 94 0 74 Z')
      ctx.save()
      ctx.clip(clip)
      stripes.forEach((c, i) => {
        ctx.fillStyle = c
        ctx.fillRect(-235, -48 + i * 22, 240, 23)
      })
      ctx.restore()
      ctx.strokeStyle = '#5c3c73'
      ctx.lineWidth = 3.2
      ctx.stroke(clip)
      // 飘散小糖星
      for (const [sx, sy, r] of [
        [-188, -10, 9],
        [-206, 28, 7],
      ] as const) {
        fillPath(
          ctx,
          `M${sx} ${sy - r} Q${sx} ${sy} ${sx + r} ${sy} Q${sx} ${sy} ${sx} ${sy + r} Q${sx} ${sy} ${sx - r} ${sy} Q${sx} ${sy} ${sx} ${sy - r} Z`,
          '#fff9c4',
        )
      }
      ctx.restore()
    }
  } else {
    // 彩虹糖霜肩饰 + 云朵扣
    const cloud = dye(ctx, -40, 0, 40, 32, '#ffffff', '#f5ecff')
    fillPath(
      ctx,
      'M-104 8 Q-72 -12 -34 6 Q0 -4 34 6 Q72 -12 104 8 Q86 28 46 22 Q0 36 -46 22 Q-86 28 -104 8 Z',
      cloud,
      '#694b82',
      2.8,
    )
    fillPath(
      ctx,
      'M0 2 L6 12 L16 14 L8 22 L10 32 L0 26 L-10 32 L-8 22 L-16 14 L-6 12 Z',
      '#ffe866',
      '#996014',
      2.2,
    )
  }
  ctx.restore()
}

// 3. 纯白圣光天使羽翼
export function drawWingsCape(ctx: CanvasRenderingContext2D, pose: CapePose, layer: 'back' | 'front') {
  const wind = place(ctx, pose)
  const edge = '#697fa3'
  if (layer === 'back') {
    for (const side of sides) {
      ctx.save()
      ctx.scale(side, 1)
      ctx.translate(42, -16)
      ctx.rotate(-0.18 + wind * 0.14)
      const feather = dye(ctx, 0, -56, 136, 48, '#ffffff', '#eef5ff', '#cfe0f5')
      fillPath(
        ctx,
        'M0 8 C28 -58 98 -82 142 -48 C154 -28 134 -6 106 4 C122 14 106 32 76 30 C84 44 62 56 36 42 Q12 46 0 28 Z',
        feather,
        edge,
        3.2,
      )
      // 羽片分纹高光
      ctx.strokeStyle = '#9bb3d6'
      ctx.lineWidth = 2.6
      ctx.beginPath()
      ctx.moveTo(34, -8)
      ctx.quadraticCurveTo(84, -36, 128, -42)
      ctx.moveTo(28, 12)
      ctx.quadraticCurveTo(68, 2, 102, 4)
      ctx.moveTo(24, 24)
      ctx.quadraticCurveTo(48, 22, 72, 28)
      ctx.stroke()
      ctx.restore()
    }
  } else {
    // 胸前金羽毛领扣
    const gold = dye(ctx, -20, 4, 20, 30, '#fff7bd', '#ffd147')
    fillPath(ctx, 'M-30 14 Q0 4 30 14 Q0 28 -30 14 Z', '#fffaf0', edge, 2.4)
    fillPath(ctx, 'M0 4 L11 16 L0 28 L-11 16 Z', gold, '#8f5d14', 2.4)
  }
  ctx.restore()
}

// 4. 暗红小恶魔蝙蝠翼
export function drawBatCape(ctx: CanvasRenderingContext2D, pose: CapePose, layer: 'back' | 'front') {
  const wind = place(ctx, pose)
  const edge = '#260b18'
  if (layer === 'back') {
    for (const side of sides) {
      ctx.save()
      ctx.scale(side, 1)
      ctx.translate(42, -14)
      ctx.rotate(-0.16 + wind * 0.16)
      const membrane = dye(ctx, 0, -56, 136, 48, '#a82246', '#611330', '#360a1e')
      fillPath(
        ctx,
        'M0 10 C32 -52 96 -82 146 -44 Q112 -18 118 8 Q84 0 76 28 Q48 16 32 42 Q12 36 0 26 Z',
        membrane,
        edge,
        3.4,
      )
      // 翼骨筋脉
      ctx.strokeStyle = '#ff6b8b66'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(4, 14)
      ctx.quadraticCurveTo(64, -46, 138, -42)
      ctx.moveTo(14, 16)
      ctx.lineTo(114, 6)
      ctx.moveTo(12, 20)
      ctx.lineTo(74, 24)
      ctx.stroke()
      ctx.restore()
    }
  } else {
    fillPath(ctx, 'M-26 10 Q0 2 26 10 Q0 24 -26 10 Z', '#4d142c', edge, 2.4)
    fillPath(ctx, 'M0 2 L10 12 L0 26 L-10 12 Z', '#ff4769', edge, 2.2)
  }
  ctx.restore()
}

// 5. 星际宇航喷气背包
export function drawJetpackCape(ctx: CanvasRenderingContext2D, pose: CapePose, layer: 'back' | 'front') {
  const wind = place(ctx, pose)
  const edge = '#344261'
  if (layer === 'back') {
    for (const side of sides) {
      ctx.save()
      ctx.scale(side, 1)
      // 罐体在肩部外侧，背架从身体背后一直连到两侧的推进器。
      fillPath(ctx, 'M53 5 Q91 -28 149 -16 L149 4 Q94 -8 53 29 Z', '#9ab0d4', edge, 2.6)
      ctx.translate(148, -14)
      ctx.rotate(0.14)
      // 双推进器金属罐体（外展至肩侧清晰可见）
      const tank = dye(ctx, -22, -62, 24, 46, '#ffffff', '#d8e3f5', '#9ab0d4')
      ctx.beginPath()
      ctx.roundRect(-22, -62, 44, 98, 18)
      ctx.fillStyle = tank
      ctx.fill()
      ctx.strokeStyle = edge
      ctx.lineWidth = 3.4
      ctx.stroke()
      // 橙色航天警戒带
      ctx.fillStyle = '#ff7b3a'
      ctx.fillRect(-20, -22, 40, 16)
      ctx.fillStyle = '#2d3b59'
      ctx.fillRect(-15, 34, 30, 12)
      // 蔚蓝喷射尾焰
      const flame = 26 + Math.abs(wind) * 16 + (pose.thrust ?? 0) * 32
      const fire = dye(ctx, 0, 46, 0, 46 + flame * 1.4, '#f0fdff', '#45d9ff', '#266eff00')
      ctx.fillStyle = fire
      ctx.beginPath()
      ctx.moveTo(-12, 46)
      ctx.quadraticCurveTo(0, 46 + flame * 1.45, 14, 46)
      ctx.fill()
      ctx.restore()
    }
  } else {
    // 胸前航天背带
    for (const side of sides) {
      ctx.save()
      ctx.scale(side, 1)
      fillPath(ctx, 'M-82 -6 L-20 24 L-30 36 L-90 6 Z', '#ff7b3a', edge, 2.4)
      ctx.restore()
    }
    ctx.beginPath()
    ctx.roundRect(-24, 8, 48, 24, 7)
    ctx.fillStyle = '#e8f0fc'
    ctx.fill()
    ctx.strokeStyle = edge
    ctx.lineWidth = 2.8
    ctx.stroke()
    ctx.fillStyle = '#38d9ff'
    ctx.fillRect(-14, 14, 12, 10)
    ctx.fillStyle = '#ff5964'
    ctx.beginPath()
    ctx.arc(10, 19, 4.5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}
