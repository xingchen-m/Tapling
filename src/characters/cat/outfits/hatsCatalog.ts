import type { HatPose } from './hat'

type Layer = 'back' | 'front'
type Paint = string | CanvasGradient

const limit = (v: number) => Math.max(-1, Math.min(1, v))

function place(ctx: CanvasRenderingContext2D, pose: HatPose) {
  ctx.save()
  ctx.translate(pose.x, pose.y)
  ctx.rotate(pose.tilt)
  ctx.scale(pose.radius / 100, pose.radius / 100)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
}

function dye(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, ...stops: string[]) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1)
  stops.forEach((c, i) => g.addColorStop(i / Math.max(1, stops.length - 1), c))
  return g
}

function fillPath(ctx: CanvasRenderingContext2D, d: string, fill: Paint, stroke?: string, width = 3) {
  const p = new Path2D(d)
  ctx.fillStyle = fill
  ctx.fill(p)
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.stroke(p)
  }
}

function strokePath(ctx: CanvasRenderingContext2D, d: string, color: string, width: number) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke(new Path2D(d))
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: Paint, stroke?: string, lw = 2.4) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = lw
    ctx.stroke()
  }
}

function lining(ctx: CanvasRenderingContext2D, color: string, edge: string, lw = 3) {
  fillPath(ctx, 'M-99 0Q-95 -24 0 -22Q95 -24 99 0C88 12 -88 12 -99 0Z', color, edge, lw)
}

// 1. 鎏金宝石皇冠
export function drawCrownHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#7d4a18'
  if (layer === 'back') {
    const inside = dye(ctx, 0, -45, 0, 10, '#801b2c', '#450d1d')
    fillPath(ctx, 'M-82 0 L-76 -46 L-36 -26 L0 -54 L36 -26 L76 -46 L82 0 Z', inside, edge, 3.5)
    // 后排红丝绒鼓包
    fillPath(ctx, 'M-64 -2 Q-52 -46 0 -48 Q52 -46 64 -2 Z', '#b52238', edge, 3)
  } else {
    const gold = dye(ctx, -90, -68, 90, 6, '#ffe98f', '#ffc43d', '#e6931e', '#ffdc70', '#c47214')
    const crown =
      'M-88 2 C-92 -28 -96 -52 -96 -58 Q-60 -26 -38 -24 L0 -74 L38 -24 Q60 -26 96 -58 C96 -52 92 -28 88 2 Q0 14 -88 2 Z'
    fillPath(ctx, crown, gold, edge, 4.2)
    // 高光棱线
    strokePath(ctx, 'M-80 -44 L-34 -16 L0 -62 L34 -16 L80 -44', '#fff6c4a8', 3.4)
    // 皇冠底座金边
    const band = dye(ctx, -90, -16, 90, 12, '#d6821c', '#ffe88a', '#d9841e')
    fillPath(ctx, 'M-90 4 Q0 17 90 4 L86 -14 Q0 -2 -86 -14 Z', band, edge, 3.6)
    // 顶部三颗珍珠金球
    for (const [x, y, r] of [
      [-94, -60, 11],
      [0, -78, 14],
      [94, -60, 11],
    ] as const) {
      const pearl = dye(ctx, x - r, y - r, x + r, y + r, '#fffdf0', '#ffd45e', '#d9831a')
      circle(ctx, x, y, r, pearl, edge, 3.2)
      circle(ctx, x - r * 0.3, y - r * 0.3, r * 0.28, '#fff')
    }
    // 嵌宝石（中红宝石、两侧蓝宝石）
    const ruby = dye(ctx, -14, -20, 14, 10, '#ff7382', '#d91f38', '#7d0d22')
    fillPath(ctx, 'M0 -14 L13 -2 L0 10 L-13 -2 Z', ruby, '#66241a', 2.8)
    circle(ctx, -4, -6, 3.4, '#ffd4dc')
    for (const s of [-1, 1]) {
      const sap = dye(ctx, s * 48 - 9, -12, s * 48 + 9, 8, '#8be6ff', '#2180d9', '#12407d')
      fillPath(ctx, `M${s * 48} -10 L${s * 48 + 9} 0 L${s * 48} 10 L${s * 48 - 9} 0 Z`, sap, '#203b59', 2.4)
      circle(ctx, s * 48 - 2.5, -3, 2.2, '#e6f9ff')
    }
    // 装饰金铆钉
    for (const x of [-72, -26, 26, 72]) circle(ctx, x, -2, 3.3, '#fff4ba', '#8f5516', 1.5)
  }
  ctx.restore()
}

// 2. 发光猫耳电竞耳机
export function drawHeadphonesHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#221e33'
  const glow = '#7be6ff'
  const pink = '#ff72b6'
  if (layer === 'back') {
    strokePath(ctx, 'M-90 12 A94 74 0 0 1 90 12', '#1d192b', 18)
  } else {
    // 耳机头梁
    const band = dye(ctx, -92, -70, 92, 10, '#5a527a', '#35304d', '#5a527a')
    ctx.beginPath()
    ctx.ellipse(0, 12, 92, 69, 0, Math.PI * 1.04, Math.PI * 1.96)
    ctx.lineWidth = 17
    ctx.strokeStyle = edge
    ctx.stroke()
    ctx.lineWidth = 11.5
    ctx.strokeStyle = band
    ctx.stroke()
    // 内侧灯条高光
    ctx.beginPath()
    ctx.ellipse(0, 12, 92, 69, 0, Math.PI * 1.15, Math.PI * 1.85)
    ctx.lineWidth = 3.2
    ctx.strokeStyle = '#a7a0ff88'
    ctx.stroke()
    // 发光猫耳配件
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      ctx.translate(49, -45)
      ctx.rotate(0.46 + 0.06 * pose.swing * side)
      fillPath(ctx, 'M-22 8 Q-4 -42 2 -46 Q10 -42 22 8 Z', '#322d47', edge, 3.6)
      const inner = dye(ctx, 0, -34, 0, 4, pink, '#c94599')
      fillPath(ctx, 'M-11 2 Q0 -26 2 -28 Q5 -26 11 2 Z', inner, '#fff0f7', 1.8)
      ctx.restore()
    }
    // 双侧耳罩
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(side * 90, 26)
      ctx.rotate(side * -0.09)
      const cup = dye(ctx, -18, -28, 18, 28, '#534a73', '#2b2640')
      ctx.beginPath()
      ctx.roundRect(-17, -27, 34, 54, 15)
      ctx.fillStyle = cup
      ctx.fill()
      ctx.strokeStyle = edge
      ctx.lineWidth = 3.6
      ctx.stroke()
      // 软垫内边
      ctx.beginPath()
      ctx.roundRect(side < 0 ? 5 : -19, -23, 14, 46, 7)
      ctx.fillStyle = '#484066'
      ctx.fill()
      ctx.strokeStyle = edge
      ctx.lineWidth = 2.4
      ctx.stroke()
      // RGB 发光环
      ctx.beginPath()
      ctx.arc(side < 0 ? -4 : 4, 0, 10.5, 0, Math.PI * 2)
      ctx.strokeStyle = side < 0 ? glow : pink
      ctx.lineWidth = 3.4
      ctx.stroke()
      circle(ctx, side < 0 ? -4 : 4, 0, 5.2, '#1f1b30')
      circle(ctx, side < 0 ? -6 : 2, -2, 2.2, '#fff')
      ctx.restore()
    }
    // 麦克风细杆（左侧）
    const bend = limit(pose.swing) * 4
    ctx.beginPath()
    ctx.moveTo(-88, 45)
    ctx.quadraticCurveTo(-72, 68 + bend, -46, 63 + bend)
    ctx.strokeStyle = edge
    ctx.lineWidth = 5.5
    ctx.stroke()
    ctx.strokeStyle = '#6c638c'
    ctx.lineWidth = 2.4
    ctx.stroke()
    circle(ctx, -44, 62 + bend, 5.5, pink, edge, 2.2)
  }
  ctx.restore()
}

// 3. 立体大眼青蛙头套
export function drawFrogHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#2c4f2b'
  if (layer === 'back') {
    lining(ctx, '#4f8241', edge, 3.2)
  } else {
    const green = dye(ctx, 0, -64, 0, 20, '#b5ed82', '#7bc758', '#529c3f')
    // 两颗萌萌蛙眼凸包
    for (const side of [-1, 1]) {
      const ex = side * 48
      const ey = -44 + 3 * limit(pose.swing * side)
      circle(ctx, ex, ey, 27, green, edge, 3.6)
      circle(ctx, ex, ey + 1, 19.5, '#fffef7', edge, 2.2)
      circle(ctx, ex + 2 * pose.swing, ey + 2, 10.5, '#25262e')
      circle(ctx, ex - 4, ey - 4, 4.4, '#fff')
      circle(ctx, ex + 5, ey + 5, 2, '#fff')
    }
    // 毛绒青蛙帽身
    const body = 'M-99 4 C-99 -40 -52 -56 0 -56 C52 -56 99 -40 99 4 Q86 14 70 4 Q0 -14 -70 4 Q-86 14 -99 4 Z'
    fillPath(ctx, body, green, edge, 3.8)
    // 顶部绒面高光
    fillPath(ctx, 'M-62 -28 Q-12 -52 58 -32 Q12 -40 -62 -28 Z', '#e4ffc499')
    // 小腮红 + 微笑线
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#ff9fa8b0'
      ctx.beginPath()
      ctx.ellipse(side * 63, -8, 13, 7, side * -0.1, 0, Math.PI * 2)
      ctx.fill()
    }
    strokePath(ctx, 'M-24 -18 Q0 -6 24 -18', edge, 3.2)
    // 两侧小下巴绑带扣
    for (const side of [-1, 1]) {
      fillPath(ctx, `M${side * 87} 0 L${side * 83} 24 Q${side * 76} 28 ${side * 72} 22 L${side * 75} -2 Z`, '#75bd55', edge, 2.6)
    }
  }
  ctx.restore()
}

// 4. 瓦楞纸箱头套（猫咪躲箱经典梗）
export function drawBoxHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#5e3d24'
  if (layer === 'back') {
    fillPath(ctx, 'M-92 8 L-86 -58 L86 -58 L92 8 Q0 18 -92 8 Z', '#8f633b', edge, 3)
  } else {
    ctx.translate(0, 10)
    const front = dye(ctx, -90, -58, 90, 8, '#efd0a0', '#d6a36b', '#b8814a')
    const flapL = dye(ctx, -114, -42, -70, -74, '#f5d7ab', '#c9945d')
    const flapR = dye(ctx, 70, -74, 114, -38, '#f5d7ab', '#c9945d')
    // 两侧掀开的纸箱盖（折痕带浅高光）
    fillPath(ctx, 'M-86 -52 L-116 -32 L-100 -6 L-76 -26 Z', flapL, edge, 3.2)
    fillPath(ctx, 'M86 -52 L116 -30 L100 -4 L76 -26 Z', flapR, edge, 3.2)
    strokePath(ctx, 'M-85 -49 L-110 -32 M85 -49 L110 -30', '#fff0d499', 2)
    // 箱体正面（微弧下缘贴合圆润头顶）
    const bodyPath = 'M-92 2 L-85 -54 L85 -54 L92 2 Q0 18 -92 2 Z'
    fillPath(ctx, bodyPath, front, edge, 3.8)
    // 纸箱下沿内壁柔和投影
    fillPath(ctx, 'M-89 -3 Q0 13 89 -3 L92 3 Q0 18 -92 3 Z', '#8c5a3052')
    // 牛皮纸顶部柔和受光边
    strokePath(ctx, 'M-80 -49 L80 -49', '#fff3db88', 2.4)
    // 半透明封箱胶带
    fillPath(ctx, 'M-18 -54 L18 -54 L16 10 Q0 12 -16 10 Z', '#f7e9cbab', '#b89462', 1.8)
    strokePath(ctx, 'M-13 -34 L12 -26 M-12 -10 L13 -16', '#fffaf099', 2.2)
    // 手绘向上箭头
    strokePath(ctx, 'M-64 -20 L-64 -38 M-71 -31 L-64 -39 L-57 -31', '#734a28', 2.8)
    strokePath(ctx, 'M-72 -14 L-56 -14', '#734a28', 2.8)
    // 快递条形码贴纸
    ctx.save()
    ctx.translate(54, -24)
    ctx.rotate(0.1)
    fillPath(ctx, 'M-18 -10 L18 -10 L18 10 L-18 10 Z', '#fffaf0', edge, 2)
    for (let i = -12; i <= 12; i += 5) strokePath(ctx, `M${i} -6 L${i} 6`, '#4a3220', 2)
    ctx.restore()
    // 顶部立体猫耳洞（深内壁 + 纸板切边厚度）
    for (const s of [-1, 1]) {
      ctx.save()
      ctx.scale(s, 1)
      fillPath(ctx, 'M30 -54 Q46 -36 62 -54 Z', '#4d301a', edge, 2.2)
      fillPath(ctx, 'M33 -54 Q46 -42 59 -54 Z', '#7d5230')
      ctx.restore()
    }
    // 右下角红色易碎小贴纸
    fillPath(ctx, 'M28 -6 L44 -6 L42 6 L30 6 Z', '#e85848', '#78251d', 1.8)
  }
  ctx.restore()
}

// 5. 暗夜黑客连帽兜帽
export function drawHoodHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#12101a'
  if (layer === 'back') {
    const deep = dye(ctx, 0, -54, 0, 22, '#3d3659', '#211c33')
    fillPath(ctx, 'M-98 18 C-102 -46 -52 -66 0 -66 C52 -66 102 -46 98 18 Z', deep, edge, 3.6)
  } else {
    const fabric = dye(ctx, -94, -62, 94, 22, '#6c6294', '#463f63', '#2e2945')
    // 兜帽外拱（贴合头型 + 明确明暗区分）
    const outer =
      'M-98 26 C-100 -36 -54 -62 0 -62 C54 -62 100 -36 98 26 Q88 34 78 22 C80 -22 44 -38 0 -38 C-44 -38 -80 -22 -78 22 Q-88 34 -98 26 Z'
    fillPath(ctx, outer, fabric, edge, 3.8)
    // 兜帽荧光青绿滚边（解决黑猫+深兜帽对比度不足）
    strokePath(ctx, 'M-82 22 C-82 -20 -44 -38 0 -38 C44 -38 82 -20 82 22', '#4ef09c', 3.4)
    strokePath(ctx, 'M-88 8 C-88 -30 -48 -49 0 -49 C48 -49 88 -30 88 8', '#a198cc66', 2.8)
    // 两侧荧光绿抽绳
    const sway = limit(pose.swing) * 6
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(side * 86, 22)
      ctx.quadraticCurveTo(side * 86 + sway, 46, side * 81 + sway * 1.4, 60)
      ctx.strokeStyle = edge
      ctx.lineWidth = 6.5
      ctx.stroke()
      ctx.strokeStyle = '#52f09c'
      ctx.lineWidth = 3.2
      ctx.stroke()
      circle(ctx, side * 81 + sway * 1.4, 62, 4.2, '#52f09c', edge, 2)
    }
    strokePath(ctx, 'M0 -60 L0 -38', '#2a243d', 2.4)
  }
  ctx.restore()
}

// 6. 航海草帽（经典红带）
export function drawStrawHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#7d4d1b'
  if (layer === 'back') {
    const under = dye(ctx, -110, 0, 110, 0, '#c28336', '#7a4818', '#b87a30')
    fillPath(ctx, 'M-116 0 C-102 -18 102 -18 116 0 C110 22 -110 22 -116 0 Z', under, edge, 3)
  } else {
    // 宽草帽檐
    const brim = dye(ctx, -116, -12, 116, 12, '#f5c462', '#ffe699', '#e3a63e', '#cc8625')
    fillPath(ctx, 'M-118 2 C-98 -22 98 -22 118 2 C92 16 -92 16 -118 2 Z', brim, edge, 3.6)
    // 圆穹顶
    const dome = dye(ctx, -56, -68, 56, -8, '#ffe699', '#f2b84b', '#cc8426')
    fillPath(ctx, 'M-64 -6 C-62 -56 -32 -70 0 -70 C32 -70 62 -56 64 -6 Q0 4 -64 -6 Z', dome, edge, 3.6)
    // 编织纹路
    strokePath(ctx, 'M-58 -24 Q0 -14 58 -24 M-52 -42 Q0 -34 52 -42 M-36 -58 Q0 -52 36 -58', '#b8782866', 2)
    strokePath(ctx, 'M-96 2 Q0 12 96 2', '#b8782866', 2)
    // 标志性鲜红帽带
    const ribbon = dye(ctx, -64, -22, 64, -2, '#b81d2a', '#ff4747', '#d9232f', '#991622')
    fillPath(ctx, 'M-65 -4 Q0 8 65 -4 L62 -20 Q0 -8 -62 -20 Z', ribbon, '#6e141a', 3)
    // 顶部高光弧
    strokePath(ctx, 'M-38 -52 Q-10 -66 28 -55', '#fff8d4b5', 3.4)
  }
  ctx.restore()
}

// 7. 午夜星月巫师帽
export function drawWizardHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#211842'
  const bend = limit(pose.swing) * 14
  const lag = limit(pose.secondary ?? 0) * 10
  if (layer === 'back') {
    const under = dye(ctx, -110, 0, 110, 0, '#2e225c', '#181136', '#2e225c')
    fillPath(ctx, 'M-112 2 C-98 -18 98 -18 112 2 C104 20 -104 20 -112 2 Z', under, edge, 3.2)
  } else {
    // 宽帽檐
    const brim = dye(ctx, -112, -14, 112, 12, '#4f3a8f', '#342466', '#25194d')
    fillPath(ctx, 'M-114 4 C-92 -22 92 -22 114 4 C88 18 -88 18 -114 4 Z', brim, edge, 3.6)
    strokePath(ctx, 'M-104 4 Q0 14 104 4', '#ffd86b', 2.8)
    // 尖顶弯曲帽身（带弹性摆动）
    const cone = dye(ctx, -56, -86, 56, -4, '#6a4fb8', '#3c2978', '#22164a')
    ctx.beginPath()
    ctx.moveTo(-64, -4)
    ctx.bezierCurveTo(-48, -42, -14 + bend * 0.5, -76, 42 + bend + lag, -82 + Math.abs(bend) * 0.3)
    ctx.quadraticCurveTo(22 + bend * 0.6, -54, 64, -4)
    ctx.quadraticCurveTo(0, 8, -64, -4)
    ctx.closePath()
    ctx.fillStyle = cone
    ctx.fill()
    ctx.strokeStyle = edge
    ctx.lineWidth = 3.6
    ctx.stroke()
    // 金色星月帽带
    const sash = dye(ctx, -64, -18, 64, 0, '#d6971c', '#ffe985', '#cc8616')
    fillPath(ctx, 'M-64 -2 Q0 10 64 -2 L58 -17 Q0 -6 -58 -17 Z', sash, '#6b4314', 2.8)
    // 帽身金色小星星与弯月
    fillPath(ctx, 'M-24 -28 C-14 -24 -12 -34 -18 -40 C-8 -38 -6 -22 -24 -28 Z', '#ffe885')
    const star = (sx: number, sy: number, r: number) => {
      fillPath(
        ctx,
        `M${sx} ${sy - r} Q${sx} ${sy} ${sx + r} ${sy} Q${sx} ${sy} ${sx} ${sy + r} Q${sx} ${sy} ${sx - r} ${sy} Q${sx} ${sy} ${sx} ${sy - r} Z`,
        '#fff6b5',
      )
    }
    star(14, -40, 8.5)
    star(-4, -56, 5.5)
    // 帽尖小垂星
    circle(ctx, 43 + bend + lag, -82 + Math.abs(bend) * 0.3, 5, '#ffe885', '#784c14', 1.8)
  }
  ctx.restore()
}

// 8. 悬浮金色圣光环
export function drawHaloHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const bob = pose.swing * 5
  ctx.translate(0, -52 + bob)
  ctx.save()
  ctx.shadowColor = '#ffd84d'
  ctx.shadowBlur = 14
  if (layer === 'back') {
    ctx.beginPath()
    ctx.ellipse(0, 0, 72, 20, 0, Math.PI, Math.PI * 2)
    ctx.strokeStyle = '#d48d1e'
    ctx.lineWidth = 13
    ctx.stroke()
    ctx.strokeStyle = '#ffe985'
    ctx.lineWidth = 7.5
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.ellipse(0, 0, 72, 20, 0, 0, Math.PI)
    ctx.strokeStyle = '#cc8118'
    ctx.lineWidth = 14
    ctx.stroke()
    ctx.strokeStyle = dye(ctx, -72, 0, 72, 0, '#fff4a6', '#ffd24d', '#fff8c4')
    ctx.lineWidth = 8.5
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(0, 0, 72, 20, 0, Math.PI * 0.15, Math.PI * 0.85)
    ctx.strokeStyle = '#ffffffcc'
    ctx.lineWidth = 2.6
    ctx.stroke()
    // 两侧小光点星
    for (const [sx, sy, r] of [
      [-82, -6, 6],
      [82, -10, 5],
      [62, -22, 4],
    ] as const) {
      fillPath(
        ctx,
        `M${sx} ${sy - r} Q${sx} ${sy} ${sx + r} ${sy} Q${sx} ${sy} ${sx} ${sy + r} Q${sx} ${sy} ${sx - r} ${sy} Q${sx} ${sy} ${sx} ${sy - r} Z`,
        '#fff9d6',
      )
    }
  }
  ctx.restore()
  ctx.restore()
}

// 9. 绯红小恶魔角
export function drawHornsHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  if (layer === 'back') return
  place(ctx, pose)
  const edge = '#3d0f1d'
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.scale(side, 1)
    ctx.translate(48, -14)
    ctx.rotate(0.18 + side * 0.04 * pose.swing)
    const horn = dye(ctx, 0, -56, 20, 6, '#ff6176', '#c91d3b', '#521126')
    fillPath(ctx, 'M-20 8 C-20 -18 0 -46 30 -56 C24 -30 22 -8 18 10 Q0 16 -20 8 Z', horn, edge, 3.6)
    // 角纹与高光
    strokePath(ctx, 'M-12 -8 Q2 -12 16 -5 M-6 -24 Q6 -28 20 -21', '#3d0f1d80', 2.4)
    strokePath(ctx, 'M-8 -18 Q4 -36 22 -48', '#ff9eb0bb', 3)
    // 根部小绒圈
    fillPath(ctx, 'M-22 10 Q0 2 20 12 Q0 20 -22 10 Z', '#4d1b30', edge, 2.4)
    ctx.restore()
  }
  ctx.restore()
}

// 10. 暴富财神官帽（双翅微颤）
export function drawCaishenHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#691216'
  const wingFlap = limit(pose.swing) * 6 + limit(pose.secondary ?? 0) * 4
  if (layer === 'back') {
    // 左右平展金纹帽翅
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      ctx.translate(72, -16)
      ctx.rotate((wingFlap * side * Math.PI) / 180)
      const wing = dye(ctx, 0, -14, 62, 10, '#ffea80', '#e89d1e', '#b5610e')
      fillPath(ctx, 'M0 -8 Q28 -22 60 -12 Q66 0 56 12 Q28 10 0 8 Z', wing, edge, 3.2)
      fillPath(ctx, 'M10 -4 Q32 -12 52 -6 Q54 0 48 6 Q28 4 10 3 Z', '#c91c26', edge, 2)
      circle(ctx, 42, -1, 4.5, '#ffe885')
      ctx.restore()
    }
    lining(ctx, '#871419', edge, 3)
  } else {
    const red = dye(ctx, -82, -56, 82, 4, '#ff5938', '#d61c22', '#8f0f19')
    // 高耸圆冠
    fillPath(ctx, 'M-78 0 C-82 -44 -52 -64 0 -64 C52 -64 82 -44 78 0 Z', red, edge, 3.8)
    // 顶部祥云弧金线
    const gold = dye(ctx, -82, -20, 82, 10, '#d48617', '#ffec8a', '#d98916')
    fillPath(ctx, 'M-82 2 Q0 14 82 2 L78 -16 Q0 -4 -78 -16 Z', gold, edge, 3.4)
    // 正中金元宝 + 翠玉珠
    fillPath(ctx, 'M-26 -30 Q-12 -18 0 -22 Q12 -18 26 -30 Q22 -48 0 -48 Q-22 -48 -26 -30 Z', '#ffe880', edge, 2.8)
    fillPath(ctx, 'M-14 -36 Q0 -46 14 -36 Q0 -26 -14 -36 Z', '#ffbf3b', edge, 2)
    circle(ctx, 0, -7, 10, '#ffdf6b', edge, 2.6)
    circle(ctx, 0, -7, 6.2, '#22b386', '#105c45', 1.8)
    circle(ctx, -2, -9, 2, '#c8fff0')
    strokePath(ctx, 'M-52 -42 Q-20 -58 24 -55', '#ffab8888', 3.4)
  }
  ctx.restore()
}

// 11. 米其林蓬松高顶厨师帽
export function drawChefHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#696470'
  if (layer === 'back') {
    lining(ctx, '#e2e0e8', edge, 2.8)
  } else {
    const cloud = dye(ctx, -70, -82, 70, -8, '#ffffff', '#f7f6fa', '#e2dfeb')
    // 三朵蓬松云顶
    fillPath(
      ctx,
      'M-68 -14 C-94 -28 -90 -68 -52 -66 C-42 -94 42 -94 52 -66 C90 -68 94 -28 68 -14 Z',
      cloud,
      edge,
      3.6,
    )
    // 褶皱线
    strokePath(ctx, 'M-34 -18 Q-40 -42 -28 -58 M0 -16 L0 -62 M34 -18 Q40 -42 28 -58', '#c8c3d4', 3)
    // 纯白帽带
    const band = dye(ctx, -70, -18, 70, 8, '#f0edf5', '#ffffff', '#dedbe6')
    fillPath(ctx, 'M-72 4 Q0 14 72 4 L68 -18 Q0 -8 -68 -18 Z', band, edge, 3.4)
    // 精致红丝带点缀
    strokePath(ctx, 'M-69 -3 Q0 7 69 -3', '#eb4b59', 4.5)
    // 高光弧
    strokePath(ctx, 'M-44 -72 Q0 -88 38 -74', '#ffffff', 4.5)
  }
  ctx.restore()
}

// 12. 星际泡泡宇航头盔
export function drawAstroHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#364463'
  if (layer === 'back') {
    // 后半圈宇航头盔壳体
    const shell = dye(ctx, -108, -80, 108, 60, '#f2f6ff', '#cbd6ed')
    circle(ctx, 0, 26, 98, shell, edge, 3.6)
  } else {
    // 半透明玻璃穹顶反光
    const glass = dye(ctx, -84, -66, 84, 86, '#a6ecff55', '#5aa2ff28', '#243a7a40')
    ctx.beginPath()
    ctx.ellipse(0, 26, 95, 92, 0, Math.PI * 0.94, Math.PI * 2.06)
    ctx.fillStyle = glass
    ctx.fill()
    // 金属外圈轮廓
    ctx.beginPath()
    ctx.ellipse(0, 26, 98, 95, 0, Math.PI * 0.98, Math.PI * 2.02)
    ctx.strokeStyle = edge
    ctx.lineWidth = 4.6
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(0, 26, 98, 95, 0, Math.PI * 0.98, Math.PI * 2.02)
    ctx.strokeStyle = '#e8f1ff'
    ctx.lineWidth = 2.4
    ctx.stroke()
    // 顶部可爱橙色信号天线
    const sway = limit(pose.swing) * 6
    ctx.beginPath()
    ctx.moveTo(0, -68)
    ctx.quadraticCurveTo(sway * 0.5, -84, sway, -90)
    ctx.strokeStyle = edge
    ctx.lineWidth = 5
    ctx.stroke()
    circle(ctx, sway, -92, 7.5, '#ff8e3c', edge, 2.6)
    circle(ctx, sway - 2, -94, 2.5, '#fff5db')
    // 弧形玻璃高光
    ctx.beginPath()
    ctx.arc(-10, 14, 72, Math.PI * 1.12, Math.PI * 1.44)
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'
    ctx.lineWidth = 8.5
    ctx.stroke()
    circle(ctx, 48, -32, 6, 'rgba(255,255,255,0.8)')
    // 两侧耳部通信圆盘
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.roundRect(side * 96 - 12, 8, 24, 38, 10)
      ctx.fillStyle = dye(ctx, side * 96 - 12, 8, side * 96 + 12, 46, '#ffffff', '#b8c8e6')
      ctx.fill()
      ctx.strokeStyle = edge
      ctx.lineWidth = 3.2
      ctx.stroke()
      circle(ctx, side * 96, 27, 5, '#4ac8ff', edge, 1.8)
    }
  }
  ctx.restore()
}

// 13. 草莓奶油贝雷帽
export function drawBeretHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#7c2b48'
  if (layer === 'back') {
    lining(ctx, '#c74870', edge, 3)
  } else {
    const felt = dye(ctx, -90, -56, 84, 6, '#ff9ebd', '#ff6496', '#d9386b')
    // 软塌圆润贝雷帽体
    fillPath(
      ctx,
      'M-92 0 C-118 -14 -106 -52 -54 -56 C0 -64 62 -56 92 -34 C112 -18 106 4 86 4 Q0 -12 -92 0 Z',
      felt,
      edge,
      3.8,
    )
    // 草莓籽点缀
    ctx.fillStyle = '#fff3b8'
    for (const [sx, sy] of [
      [-62, -26],
      [-28, -38],
      [14, -40],
      [54, -26],
      [26, -18],
      [-10, -20],
    ] as const) {
      ctx.beginPath()
      ctx.ellipse(sx, sy, 3.6, 5.6, 0.2, 0, Math.PI * 2)
      ctx.fill()
    }
    // 顶部翠绿草莓蒂叶
    const leaf = dye(ctx, -20, -64, 20, -40, '#8fe070', '#48a845')
    fillPath(
      ctx,
      'M0 -50 Q-26 -62 -36 -44 Q-16 -38 0 -46 Q16 -38 36 -44 Q26 -62 0 -50 Z',
      leaf,
      '#285c2b',
      2.6,
    )
    fillPath(ctx, 'M-4 -50 L-2 -68 Q4 -70 7 -64 L4 -50 Z', '#4da342', '#285c2b', 2.4)
    // 帽口深莓红滚边
    fillPath(ctx, 'M-92 2 Q0 -12 88 2 L84 -6 Q0 -18 -88 -6 Z', '#b52f59', edge, 2.2)
    strokePath(ctx, 'M-76 -34 Q-32 -52 18 -49', '#ffd4e4b5', 3.4)
  }
  ctx.restore()
}

// 14. 星月长尾睡帽（带弹性绒球）
export function drawSleepcapHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#3a4678'
  const bend = limit(pose.swing) * 14
  const lag = limit(pose.secondary ?? 0) * 10
  if (layer === 'back') {
    lining(ctx, '#4e61a3', edge, 3)
  } else {
    const fabric = dye(ctx, -84, -64, 84, 8, '#95b2f5', '#6882d4', '#4b5ea8')
    // 下垂的柔软长帽尾
    ctx.beginPath()
    ctx.moveTo(-88, -6)
    ctx.bezierCurveTo(-82, -62, -16, -78, 56, -42)
    ctx.bezierCurveTo(96, -24, 114 + bend, 16 + lag, 108 + bend, 40 + lag)
    ctx.quadraticCurveTo(86 + bend * 0.6, 20 + lag * 0.5, 68, -6)
    ctx.quadraticCurveTo(0, -16, -88, -6)
    ctx.closePath()
    ctx.fillStyle = fabric
    ctx.fill()
    ctx.strokeStyle = edge
    ctx.lineWidth = 3.6
    ctx.stroke()
    // 星星印花
    for (const [sx, sy, r] of [
      [-34, -36, 7],
      [16, -34, 8.5],
      [58, -16, 6],
    ] as const) {
      fillPath(
        ctx,
        `M${sx} ${sy - r} Q${sx} ${sy} ${sx + r} ${sy} Q${sx} ${sy} ${sx} ${sy + r} Q${sx} ${sy} ${sx - r} ${sy} Q${sx} ${sy} ${sx} ${sy - r} Z`,
        '#fff6b8',
      )
    }
    // 毛绒宽滚边
    const fluff = dye(ctx, 0, -24, 0, 10, '#ffffff', '#e6edfc')
    fillPath(
      ctx,
      'M-96 2 Q-102 -16 -84 -18 Q-68 -28 -48 -20 Q-26 -30 0 -22 Q26 -30 48 -20 Q68 -28 84 -18 Q102 -16 96 2 Q80 10 60 2 Q28 8 0 0 Q-28 8 -60 2 Q-80 10 -96 2 Z',
      fluff,
      '#6877a8',
      3,
    )
    // 末端毛绒球
    const px = 109 + bend + lag * 0.4
    const py = 44 + lag
    circle(ctx, px, py, 16, fluff, '#6877a8', 3)
    circle(ctx, px - 5, py - 5, 5, '#ffffff')
  }
  ctx.restore()
}

// 15. 红白经典鸭舌帽（十万伏特 & 像素风百搭）
export function drawCapHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#691820'
  if (layer === 'back') {
    lining(ctx, '#b82530', edge, 3)
  } else {
    const red = dye(ctx, -84, -64, 84, 0, '#ff595e', '#e62e3d', '#b51828')
    // 拱形帽冠
    fillPath(ctx, 'M-82 -2 C-86 -52 -46 -68 0 -68 C46 -68 86 -52 82 -2 Q0 6 -82 -2 Z', red, edge, 3.8)
    // 正面白拼块
    fillPath(ctx, 'M-44 -2 C-44 -42 -26 -64 0 -64 C26 -64 44 -42 44 -2 Z', '#fffaf5', edge, 3)
    // 复古绿/白标志弧
    strokePath(ctx, 'M-18 -20 A22 22 0 0 1 18 -20', '#2bbd86', 7)
    strokePath(ctx, 'M-8 -16 L8 -16', '#2bbd86', 5.5)
    // 前伸鸭舌帽檐
    const visor = dye(ctx, -98, -14, 98, 22, '#f03040', '#b01625')
    fillPath(ctx, 'M-98 -2 C-58 -16 58 -16 98 -2 C82 26 -82 26 -98 -2 Z', visor, edge, 3.8)
    strokePath(ctx, 'M-78 4 Q0 18 78 4', '#ff9e9e88', 2.8)
    // 顶扣
    circle(ctx, 0, -68, 7.5, '#fff5f5', edge, 2.6)
  }
  ctx.restore()
}

// 16. 骷髅三角海盗帽
export function drawPirateHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#1c1824'
  if (layer === 'back') {
    lining(ctx, '#2b2436', edge, 3)
  } else {
    const leather = dye(ctx, -110, -70, 110, 12, '#4d415c', '#2e2538', '#1a1424')
    // 三角海盗帽身
    fillPath(
      ctx,
      'M-114 -4 C-110 -28 -68 -36 -38 -56 Q0 -76 38 -56 C68 -36 110 -28 114 -4 Q72 12 0 2 Q-72 12 -114 -4 Z',
      leather,
      edge,
      4,
    )
    // 金色滚边
    strokePath(
      ctx,
      'M-108 -6 C-102 -24 -64 -32 -36 -50 Q0 -68 36 -50 C64 -32 102 -24 108 -6',
      '#f5c354',
      4.5,
    )
    // 可爱白色小骷髅徽章
    circle(ctx, 0, -30, 15, '#fff9eb', edge, 2.4)
    fillPath(ctx, 'M-9 -18 L9 -18 L7 -11 L-7 -11 Z', '#fff9eb', edge, 2)
    circle(ctx, -5.5, -31, 3.4, edge)
    circle(ctx, 5.5, -31, 3.4, edge)
    strokePath(ctx, 'M-18 -14 L18 -26 M-18 -26 L18 -14', '#fff9eb', 3.6)
    // 右侧红羽毛（弹性摆动）
    ctx.save()
    ctx.translate(78, -28)
    ctx.rotate(0.4 + 0.14 * limit(pose.swing))
    fillPath(ctx, 'M0 0 Q14 -26 42 -36 Q32 -12 0 0 Z', '#e83848', '#6e1620', 2.4)
    strokePath(ctx, 'M4 -2 Q20 -18 36 -31', '#ffb8bf', 1.8)
    ctx.restore()
  }
  ctx.restore()
}

// 17. 万圣捣蛋南瓜帽
export function drawPumpkinHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#6e2e0f'
  if (layer === 'back') {
    lining(ctx, '#b84b14', edge, 3)
  } else {
    const orange = dye(ctx, -84, -62, 84, 8, '#ffbe4f', '#ff7b24', '#d94d16')
    // 胖胖南瓜分瓣轮廓
    fillPath(ctx, 'M-82 0 C-98 -32 -66 -58 -36 -54 C-20 -64 20 -64 36 -54 C66 -58 98 -32 82 0 Q0 14 -82 0 Z', orange, edge, 3.8)
    // 瓜棱阴影弧
    strokePath(ctx, 'M-38 -52 C-52 -30 -50 -8 -36 2 M38 -52 C52 -30 50 -8 36 2', '#b84312', 3.2)
    // 杰克灯微笑刻纹
    fillPath(ctx, 'M-30 -26 L-20 -38 L-10 -26 Z M10 -26 L20 -38 L30 -26 Z', '#ffef85', edge, 2)
    fillPath(ctx, 'M-24 -14 Q0 0 24 -14 L18 -6 Q0 2 -18 -6 Z', '#ffef85', edge, 2)
    // 绿色南瓜蒂与藤蔓
    fillPath(ctx, 'M-10 -56 Q-14 -76 2 -82 Q14 -80 8 -56 Z', '#4d9938', '#26521b', 3)
    const sway = limit(pose.swing) * 6
    ctx.beginPath()
    ctx.moveTo(6, -60)
    ctx.bezierCurveTo(26, -72, 42, -52 + sway, 32, -40 + sway)
    ctx.strokeStyle = '#3d822c'
    ctx.lineWidth = 4
    ctx.stroke()
    // 高光弧
    strokePath(ctx, 'M-62 -24 Q-54 -44 -34 -46', '#ffea9ca8', 4)
  }
  ctx.restore()
}

// 18. 葱色歌姬双马尾发饰耳机
export function drawTwintailHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#1f4d52'
  const teal = dye(ctx, 0, -40, 0, 80, '#85f5ea', '#38d1c7', '#1c9e99')
  const sway = limit(pose.swing) * 8
  const lag = limit(pose.secondary ?? 0) * 6
  if (layer === 'back') {
    // 飘逸双马尾发束
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      ctx.translate(78, -26)
      ctx.rotate(side * -0.06 + (sway * 0.015))
      ctx.beginPath()
      ctx.moveTo(0, -10)
      ctx.bezierCurveTo(42, -2, 58 + lag, 46, 48 + lag * 1.4, 96)
      ctx.quadraticCurveTo(24 + lag, 108, 12 + lag * 0.6, 86)
      ctx.bezierCurveTo(18, 44, 16, 18, -8, 12)
      ctx.closePath()
      ctx.fillStyle = teal
      ctx.fill()
      ctx.strokeStyle = edge
      ctx.lineWidth = 3.4
      ctx.stroke()
      strokePath(ctx, 'M18 10 Q38 42 32 82', '#c8fff8a6', 4)
      ctx.restore()
    }
  } else {
    // 精致细头梁
    ctx.beginPath()
    ctx.ellipse(0, 12, 88, 66, 0, Math.PI * 1.05, Math.PI * 1.95)
    ctx.strokeStyle = '#252636'
    ctx.lineWidth = 10
    ctx.stroke()
    ctx.strokeStyle = '#48d6cc'
    ctx.lineWidth = 3
    ctx.stroke()
    // 两侧霓虹方块发卡 & 小耳麦
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      ctx.translate(70, -28)
      ctx.rotate(0.32)
      fillPath(ctx, 'M-16 -22 L16 -22 L16 22 L-16 22 Z', '#2a2b3d', '#151624', 3)
      ctx.strokeStyle = '#ff6ec7'
      ctx.lineWidth = 3.4
      ctx.strokeRect(-10, -16, 20, 32)
      ctx.restore()
      // 小耳罩
      ctx.save()
      ctx.translate(side * 86, 28)
      ctx.beginPath()
      ctx.roundRect(-12, -20, 24, 40, 10)
      ctx.fillStyle = '#2e2f42'
      ctx.fill()
      ctx.strokeStyle = '#151624'
      ctx.lineWidth = 3
      ctx.stroke()
      circle(ctx, side * 2, 0, 6.5, '#59f0e6', '#ff6ec7', 2)
      ctx.restore()
    }
  }
  ctx.restore()
}
