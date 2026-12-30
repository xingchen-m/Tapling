import type { MascotDesk } from '../../../shared/model'
import type { PlayPose } from '../anatomy/paws'

type Ctx = CanvasRenderingContext2D
const dark = '#2a2636'
const sides = ['left', 'right'] as const
let table: { base: Path2D; top: Path2D; hit: Path2D } | undefined

function outline(y: number, height: number) {
  const shape = new Path2D()
  shape.roundRect(-1.06, y, 2.12, height, 0.055)
  return shape
}

function oval(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.beginPath()
  ctx.ellipse(x, y, w, h, 0, 0, 2 * Math.PI)
  ctx.fillStyle = color
  ctx.fill()
}

// 1. 经典邦戈鼓（立体双鼓 + 木纹 + 鼓耳金属环）
function drumGeometry(play: PlayPose) {
  const shape = new Path2D()
  function barrel(x: number, press: number) {
    const y = 0.088 + press * 0.04
    const path = new Path2D()
    path.moveTo(x - 0.42, y)
    path.lineTo(x - 0.315, 0.448)
    path.quadraticCurveTo(x, 0.615, x + 0.315, 0.448)
    path.lineTo(x + 0.42, y)
    path.closePath()
    shape.addPath(path)
    shape.ellipse(x, y, 0.42, 0.158, 0, 0, 2 * Math.PI)
    shape.closePath()
    return { x, y, barrel: path }
  }
  return { shape, left: barrel(-0.495, play.left.press), right: barrel(0.355, play.right.press) }
}

// 渐变属于当前画布，连续压力的中间值只使用一次。
const drumPaint = new WeakMap<Ctx, CanvasGradient[]>()
function drumColors(ctx: Ctx, x: number, y: number, press: number, index: number) {
  let paints = drumPaint.get(ctx)
  if (!paints) {
    paints = []
    drumPaint.set(ctx, paints)
  }
  let finish = paints[index]
  if (!finish) {
    finish = paints[index] = ctx.createLinearGradient(x - 0.42, 0, x + 0.42, 0)
    finish.addColorStop(0, '#7d3e24')
    finish.addColorStop(0.28, '#e39652')
    finish.addColorStop(0.42, '#ffd38c')
    finish.addColorStop(0.76, '#c46f35')
    finish.addColorStop(1, '#753820')
  }
  const slot = 2 + index * 2 + press
  let headGrad = paints[slot]
  if (!headGrad) {
    headGrad = ctx.createRadialGradient(x - 0.1, y - 0.04, 0.02, x, y, 0.38)
    headGrad.addColorStop(0, press ? '#ffd59c' : '#fffaf0')
    headGrad.addColorStop(1, press ? '#f2ab61' : '#f5d9aa')
    if (press === 0 || press === 1) paints[slot] = headGrad
  }
  return { finish, headGrad }
}

// 只缓存完全按下或松开的四种组合，节奏动画的中间值保留原始精度。
const drumPoses: ReturnType<typeof drumGeometry>[] = []
function drums(ctx: Ctx, play: PlayPose) {
  const l = play.left.press
  const r = play.right.press
  const geometry = (l === 0 || l === 1) && (r === 0 || r === 1)
    ? (drumPoses[l + 2 * r] ??= drumGeometry(play))
    : drumGeometry(play)
  for (const side of sides) {
    const { x, y, barrel } = geometry[side]
    const press = play[side].press
    const { finish, headGrad } = drumColors(ctx, x, y, press, side === 'left' ? 0 : 1)
    ctx.fillStyle = finish
    ctx.fill(barrel)
    ctx.strokeStyle = '#3b2119'
    ctx.lineWidth = 0.028
    ctx.stroke(barrel)
    // 鼓身腰箍
    ctx.strokeStyle = '#4a352e'
    ctx.lineWidth = 0.026
    ctx.beginPath()
    ctx.moveTo(x - 0.365, y + 0.21)
    ctx.quadraticCurveTo(x, y + 0.33, x + 0.365, y + 0.21)
    ctx.stroke()
    // 金属拉耳
    for (const d of [-1, 1]) {
      ctx.fillStyle = '#3d394a'
      ctx.fillRect(x + d * 0.26 - 0.024, 0.175, 0.048, 0.285)
      ctx.fillStyle = '#f2e8d5'
      ctx.fillRect(x + d * 0.26 - 0.009, 0.195, 0.018, 0.185)
    }
    // 鼓圈与羊皮鼓面
    oval(ctx, x, y + 0.048, 0.425, 0.165, '#3b2119')
    oval(ctx, x, y, 0.42, 0.158, '#ffe2b3')
    ctx.strokeStyle = '#3b2119'
    ctx.lineWidth = 0.028
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(x, y, 0.365, 0.118, 0, 0, 2 * Math.PI)
    ctx.fillStyle = headGrad
    ctx.fill()
    if (press > 0.15) {
      ctx.strokeStyle = `rgba(255, 118, 64, ${0.55 * press})`
      ctx.lineWidth = 0.02
      ctx.beginPath()
      ctx.ellipse(x, y, 0.24, 0.075, 0, 0, 2 * Math.PI)
      ctx.stroke()
    }
  }
  return geometry.shape
}

// 2. 钢琴 & RGB 机械键盘
// 颜色和渐变在热路径外复用，连击扫光只计算标量。
const rgbColors = Array.from(
  { length: 48 },
  (_, i) => 'hsl(' + (((i % 16) * 22 + Math.floor(i / 16) * 28) % 360) + ' 86% 68%)',
)
const pianoPaint = new WeakMap<Ctx, CanvasGradient[]>()
function pianoColors(ctx: Ctx) {
  let paints = pianoPaint.get(ctx)
  if (!paints) {
    paints = []
    for (const pressed of [false, true]) {
      const key = ctx.createLinearGradient(0, 0.02, 0, 0.28)
      key.addColorStop(0, pressed ? '#ffd4b8' : '#e8e5ef')
      key.addColorStop(0.2, pressed ? '#ffa07a' : '#ffffff')
      key.addColorStop(1, pressed ? '#ff8561' : '#f5f2fa')
      paints.push(key)
    }
    const black = ctx.createLinearGradient(0, 0.018, 0, 0.17)
    black.addColorStop(0, '#4c465e')
    black.addColorStop(1, '#191624')
    paints.push(black)
    pianoPaint.set(ctx, paints)
  }
  return paints
}
function light(ctx: Ctx, play: PlayPose, column: number, row: number, count: number, color: string) {
  if (play.wave < 0.03) return
  const distance = Math.abs((column + row * 0.6) / count - play.sweep)
  const strength = 1 - Math.min(distance, Math.abs(1 - distance)) * 5
  if (strength <= 0) return
  const alpha = ctx.globalAlpha
  ctx.globalAlpha *= strength * play.wave * 0.85
  ctx.fillStyle = color
  ctx.fill()
  ctx.globalAlpha = alpha
}

function keys(ctx: Ctx, play: PlayPose, piano: boolean) {
  const count = piano ? 14 : 16
  const paints = piano ? pianoColors(ctx) : undefined
  const w = 2 / count
  for (let i = 0; i < count; i++) {
    const x = -1 + i * w
    const side = x < 0 ? 'left' : 'right'
    const press = play[side].press
    const pressed =
      piano && play.pianoKey >= 0
        ? i === play.pianoKey && (play.pressure > 0.28 || play.left.press > 0 || play.right.press > 0)
        : press && Math.abs(x + w / 2 - (side === 'left' ? -0.46 : 0.32)) < w * 0.85
    for (let row = 0; row < (piano ? 1 : 3); row++) {
      ctx.fillStyle = paints ? paints[pressed ? 1 : 0] : pressed ? '#fff' : rgbColors[row * 16 + i]
      ctx.beginPath()
      ctx.roundRect(
        x + 0.004,
        0.026 + row * 0.088 + (pressed ? 0.014 : 0),
        w - 0.016,
        piano ? 0.252 : 0.068,
        0.01,
      )
      ctx.fill()
      if (!piano) light(ctx, play, i, row, count, '#fff')
    }
  }
  if (paints) {
    for (let i = 1; i < count; i++) {
      if (i % 7 !== 0 && i % 7 !== 3) {
        const bx = -1 + i * w - 0.036
        ctx.fillStyle = paints[2]
        ctx.beginPath()
        ctx.roundRect(bx, 0.018, 0.072, 0.152, 0.012)
        ctx.fill()
      }
    }
  }
}

// 3. 黑客绿光代码终端键盘
function hackerKeys(ctx: Ctx, play: PlayPose) {
  const count = 15
  const w = 1.98 / count
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < count; i++) {
      const x = -0.99 + i * w
      const side = x < 0 ? 'left' : 'right'
      const press = play[side].press
      const pressed = press && Math.abs(x + w / 2 - (side === 'left' ? -0.46 : 0.32)) < w * 0.9
      const y = 0.028 + row * 0.088 + (pressed ? 0.013 : 0)
      const isAccent = (i + row * 3) % 5 === 0
      ctx.fillStyle = pressed ? '#82ffb8' : '#162922'
      ctx.beginPath()
      ctx.roundRect(x + 0.006, y, w - 0.018, 0.068, 0.012)
      ctx.fill()
      light(ctx, play, i, row, count, '#53ffa8')
      ctx.strokeStyle = pressed ? '#d9ffea' : isAccent ? '#3df596' : '#1d7548'
      ctx.lineWidth = 0.012
      ctx.stroke()
      if (isAccent && !pressed) {
        ctx.fillStyle = '#3df596'
        ctx.fillRect(x + w * 0.3, y + 0.028, w * 0.32, 0.014)
      }
    }
  }
}

// 4. 国风红木元宝茶案
function mahjongTable(ctx: Ctx, play: PlayPose, base: Path2D, top: Path2D) {
  ctx.fillStyle = '#521a1e'
  ctx.strokeStyle = '#330f12'
  ctx.lineWidth = 0.03
  ctx.fill(base)
  ctx.stroke(base)
  const wood = ctx.createLinearGradient(0, 0, 0, 0.31)
  wood.addColorStop(0, '#8f2e2b')
  wood.addColorStop(1, '#b8463a')
  ctx.fillStyle = wood
  ctx.fill(top)
  ctx.stroke(top)
  // 金边回纹内框
  ctx.strokeStyle = '#f2c65e'
  ctx.lineWidth = 0.016
  ctx.beginPath()
  ctx.roundRect(-0.98, 0.04, 1.96, 0.23, 0.03)
  ctx.stroke()
  // 中央翡翠茶杯垫 + 小茶盏
  oval(ctx, -0.04, 0.16, 0.12, 0.056, '#1c6e59')
  oval(ctx, -0.04, 0.15, 0.082, 0.036, '#d9f2e6')
  oval(ctx, -0.04, 0.15, 0.06, 0.024, '#7cd1a8')
  // 右侧闪亮小金元宝
  ctx.save()
  ctx.translate(0.74, 0.16)
  ctx.fillStyle = '#ffd652'
  ctx.strokeStyle = '#7d4a14'
  ctx.lineWidth = 0.016
  ctx.beginPath()
  ctx.moveTo(-0.11, 0)
  ctx.quadraticCurveTo(0, 0.08, 0.11, 0)
  ctx.quadraticCurveTo(0.08, -0.06, 0.04, -0.05)
  ctx.quadraticCurveTo(0, -0.1, -0.04, -0.05)
  ctx.quadraticCurveTo(-0.08, -0.06, -0.11, 0)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
  // 左侧两枚白玉发财麻将牌
  for (let i = 0; i < 2; i++) {
    const mx = -0.86 + i * 0.125
    const my = 0.095 + (play.left.press > 0.2 ? 0.014 : 0)
    ctx.fillStyle = '#257d5a'
    ctx.beginPath()
    ctx.roundRect(mx, my + 0.02, 0.105, 0.12, 0.018)
    ctx.fill()
    ctx.fillStyle = '#fff9ed'
    ctx.strokeStyle = '#5c4b3a'
    ctx.lineWidth = 0.014
    ctx.beginPath()
    ctx.roundRect(mx, my, 0.105, 0.12, 0.018)
    ctx.fill()
    ctx.stroke()
    oval(ctx, mx + 0.052, my + 0.06, 0.026, 0.032, i === 0 ? '#d92b2b' : '#1b8559')
  }
}

// 坐标原点为桌沿中心。返回实际轮廓，供衣领遮挡和点击检测共用。
export function paintSurface(ctx: Ctx, kind: MascotDesk, play: PlayPose, night: boolean) {
  ctx.strokeStyle = dark
  ctx.lineWidth = 0.028
  if (kind === 'bongo') return drums(ctx, play)

  const { base, top, hit } = (table ??= {
    base: outline(0.065, 0.31),
    top: outline(0, 0.31),
    hit: outline(0, 0.375),
  })

  if (kind === 'mahjong') {
    mahjongTable(ctx, play, base, top)
    return hit
  }

  const wood = kind === 'wood'
  ctx.fillStyle = wood ? (night ? '#8d5b3e' : '#cc8f5a') : kind === 'hacker' ? '#12211b' : '#403b4f'
  if (wood) ctx.strokeStyle = '#5c4246'
  ctx.fill(base)
  ctx.stroke(base)
  if (wood) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 0.31)
    gradient.addColorStop(0, night ? '#b88864' : '#f2ca94')
    gradient.addColorStop(1, night ? '#d9a780' : '#ffe6be')
    ctx.fillStyle = gradient
  } else if (kind === 'hacker') {
    ctx.fillStyle = '#0e1714'
  } else {
    ctx.fillStyle = dark
  }
  ctx.fill(top)
  ctx.stroke(top)

  if (kind === 'wood') {
    // 柔润木纹细线
    ctx.strokeStyle = night ? 'rgba(92,56,36,0.22)' : 'rgba(168,108,58,0.18)'
    ctx.lineWidth = 0.014
    ctx.beginPath()
    ctx.moveTo(-0.85, 0.09)
    ctx.quadraticCurveTo(-0.2, 0.06, 0.65, 0.1)
    ctx.moveTo(-0.6, 0.22)
    ctx.quadraticCurveTo(0.15, 0.25, 0.88, 0.2)
    ctx.stroke()
    for (const side of sides) {
      const x = side === 'left' ? -0.46 : 0.32
      if (play[side].press) oval(ctx, x, 0.148, 0.21, 0.056, 'rgba(94,50,35,.22)')
    }
  } else if (kind === 'piano' || kind === 'rgb') {
    keys(ctx, play, kind === 'piano')
  } else if (kind === 'hacker') {
    hackerKeys(ctx, play)
  } else if (kind === 'dj') {
    // 中央混音推子区
    ctx.fillStyle = '#3b3552'
    ctx.beginPath()
    ctx.roundRect(-0.14, 0.06, 0.22, 0.19, 0.025)
    ctx.fill()
    ctx.fillStyle = '#ff6ec7'
    ctx.fillRect(-0.08, 0.09, 0.03, 0.13)
    ctx.fillStyle = '#5cf5ff'
    ctx.fillRect(-0.01, 0.09, 0.03, 0.13)
    for (const side of sides) {
      const x = side === 'left' ? -0.52 : 0.42
      const press = play[side].press
      oval(ctx, x, 0.155, 0.31, 0.132, '#8b80a8')
      oval(ctx, x, 0.155, 0.27, 0.112, '#161324')
      ctx.strokeStyle = press ? '#5cf5ff' : '#ff6ec7'
      ctx.lineWidth = 0.018
      ctx.beginPath()
      ctx.ellipse(x, 0.155, 0.21, 0.086, 0, 0, Math.PI * 2)
      ctx.stroke()
      oval(ctx, x, 0.155, 0.092, 0.044, press ? '#ffffff' : side === 'left' ? '#ff7ab8' : '#5cf5ff')
      ctx.fillStyle = '#d9d2ff'
      ctx.save()
      ctx.translate(x, 0.155)
      ctx.scale(1, 0.41)
      ctx.rotate(side === 'left' ? play.discAngle : -play.discAngle)
      ctx.fillRect(0.122, -0.02, 0.115, 0.04)
      ctx.restore()
    }
  } else if (kind === 'arcade') {
    // 街机按键与发光摇杆
    const colors = ['#ff5e62', '#ffd147', '#4cd9b0']
    for (const side of sides) {
      const x = side === 'left' ? -0.46 : 0.36
      const press = play[side].press
      for (let i = -1; i <= 1; i++) {
        const bx = x + i * 0.23
        oval(ctx, bx, 0.175, 0.095, 0.068, '#1a1724')
        oval(ctx, bx, 0.156 + (press ? 0.014 : 0), 0.086, 0.06, press ? '#fff' : colors[i + 1])
        oval(ctx, bx - 0.02, 0.138 + (press ? 0.014 : 0), 0.028, 0.014, 'rgba(255,255,255,0.6)')
      }
    }
  }

  return hit
}
