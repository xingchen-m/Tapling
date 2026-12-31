import { caps, type Cap } from '../../../engine/input/keys'
import type { MascotDesk, MascotEffects } from '../../../shared/model'
import type { ComputerFrame } from './controller'

type Ctx = CanvasRenderingContext2D
const capColors = ['', '#ff90ae', '#63e3d2', '#ffce58']
const palettes = {
  computer: ['#644b42', '#e7d6c5', '#fffaf0', '#ff815e', '#ffe2b1'],
  rose: ['#80495e', '#edafbf', '#fff2f1', '#fe6b97', '#ffd6eb'],
  office: ['#495466', '#b3c0cd', '#f6faff', '#56b3ed', '#bae4ff'],
  gaming: ['#211f44', '#38365c', '#5a5981', '#fd76df', '#6ff4fa'],
  terminal: ['#112c2a', '#21423c', '#325951', '#56ffae', '#9fffe3'],
} as const
type Board = keyof typeof palettes
export function isComputer(id?: MascotDesk): id is Board {
  return !!id && Object.hasOwn(palettes, id)
}
const width = 1.54,
  height = 0.494
const dx = (width - 0.066) / 14,
  dy = (height - 0.072) / 5
// 键帽中心转到观察者坐标，落爪和火花共用同一位置。
const keyX = (cap: Cap) => width - 0.033 - cap.x * dx
const keyY = (cap: Cap) => height - 0.03 - cap.y * dy
const cache = new Map<string, HTMLCanvasElement>()
const decks = new Map<string, Path2D>()
function box(c: Ctx, x: number, y: number, w: number, h: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}

// 只缓存静态层。键面以猫咪视角生成，绘制时绕键盘中心转半圈，换边只改变工位坐标。
function background(id: Board) {
  const saved = cache.get(id)
  if (saved) return saved
  const [ink, base, key, accent, highlight] = palettes[id]
  const dark = id === 'gaming' || id === 'terminal'
  const canvas = document.createElement('canvas')
  canvas.width = 680
  canvas.height = 212
  const c = canvas.getContext('2d')!
  c.scale(canvas.width / width, canvas.height / height)
  box(c, 0, 0, width, height, 0.064, ink)
  box(c, 0.019, 0.016, width - 0.038, height - 0.062, 0.047, base)
  c.font = 'bold 21px system-ui'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (const cap of caps) {
    const x = 0.033 + (cap.x - cap.width / 2) * dx
    const y = 0.03 + (cap.y - 0.5) * dy
    const w = cap.width * dx - 0.008
    const special = cap.code === 'Escape' || cap.code === 'Enter'
    box(
      c,
      x,
      y,
      w,
      dy - 0.005,
      0.017,
      id === 'gaming' ? 'hsl(' + (cap.x * 17 + cap.y * 28) + ' 95% 72%)' : ink,
    )
    box(c, x, y, w, dy - 0.017, 0.015, special ? accent : key)
    c.save()
    c.translate(x + w / 2, y + dy * 0.4)
    c.scale(0.0025, 0.0025)
    c.fillStyle = dark && !special ? highlight : ink
    c.fillText(cap.label, 0, 0)
    c.restore()
  }
  cache.set(id, canvas)
  return canvas
}
export function layout(frame: ComputerFrame, reduced: boolean) {
  const right = frame.settings.right
  const mx = (right ? 0.75 : -0.75) + (reduced ? 0 : frame.x * 0.095)
  const my = 0.59 + (reduced ? 0 : frame.y * 0.085)
  const bx = right ? -1.09 : -0.45
  const by = 0.365
  const key = caps[frame.last]
  const strike = frame.lit.find((k) => k.index === frame.last)?.pressure ?? 0
  const weight = Math.max(strike, Math.min(1, (0.48 - frame.keyAge) * 4))
  const bounce = reduced ? 0 : Math.sin(Math.min(1, frame.keyAge * 6) * Math.PI) * 0.048
  const keyboard = {
    keyboard: true,
    x: bx + width / 2 + (keyX(key) - width / 2) * weight * 0.78,
    y: by - 0.028 + (keyY(key) - 0.062 - 0.54 * dy) * weight - bounce + 0.022 * strike,
    press: strike,
  }
  const mouse = { x: mx, y: my - 0.155 + (frame.pressed ? 0.04 : 0), press: frame.pressed ? 1 : 0 }
  return { mx, my, bx, by, paws: right ? { left: keyboard, right: mouse } : { left: mouse, right: keyboard } }
}

export function hitComputer(pos: ReturnType<typeof layout>, x: number, y: number) {
  if (Math.abs(x - pos.mx) <= 0.18 && Math.abs(y - pos.my) <= 0.2)
    return Math.abs(x - pos.mx) < 0.04 ? 'middle' : x < pos.mx ? 'left' : 'right'
  const col = (width - (x - pos.bx) - 0.033) / dx
  const row = (height - (y - pos.by) - 0.03) / dy
  const index = caps.findIndex((k) => Math.abs(k.x - col) <= k.width / 2 && Math.abs(k.y - row) <= 0.5)
  return index >= 0 ? index : undefined
}

export function paintComputer(
  c: Ctx,
  id: Board,
  frame: ComputerFrame,
  pos: ReturnType<typeof layout>,
  effects: MascotEffects,
  heat: number,
) {
  const { bx, by, mx, my } = pos
  const [ink, base, key, accent] = palettes[id]
  const { settings, pressed } = frame
  const alpha = effects === 'off' ? 0 : effects === 'subtle' ? 0.42 : 1
  const cacheKey = settings.right ? 'right' : 'left'
  let shape = decks.get(cacheKey)
  if (!shape) {
    shape = new Path2D()
    shape.roundRect(bx, by, width, height, 0.064)
    shape.roundRect(settings.right ? 0.445 : -1.055, 0.36, 0.61, 0.495, 0.136)
    decks.set(cacheKey, shape)
  }
  c.save()
  c.transform(-1, 0, 0, -1, bx + width, by + height)
  c.drawImage(background(id), 0, 0, width, height)
  if (alpha && settings.ripple && frame.flashAge < 0.36) {
    const cap = caps[frame.last]
    c.save()
    c.beginPath()
    c.roundRect(0.02, 0.02, width - 0.04, height - 0.06, 0.04)
    c.clip()
    c.globalAlpha *= alpha * (1 - frame.flashAge / 0.36) * 0.64
    c.strokeStyle = accent
    c.lineWidth = 0.045 + (settings.combo ? heat : 0) * 0.054
    c.beginPath()
    c.arc(0.033 + cap.x * dx, 0.03 + cap.y * dy, 0.06 + frame.flashAge * 2.5, 0, Math.PI * 2)
    c.stroke()
    c.restore()
  }
  if (settings.depress)
    for (const { index, pressure, exact } of frame.lit) {
      const cap = caps[index]
      const x = 0.033 + (cap.x - cap.width / 2) * dx
      const y = 0.03 + (cap.y - 0.5) * dy
      c.save()
      c.globalAlpha *= pressure
      box(c, x, y, cap.width * dx - 0.008, dy - 0.005, 0.015, ink)
      box(c, x + 0.004, y + 0.012, cap.width * dx - 0.016, dy - 0.02, 0.011, accent)
      c.translate(x + cap.width * dx * 0.5, y + 0.045)
      c.scale(0.0025, 0.0025)
      c.font = 'bold 21px system-ui'
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      c.fillStyle = ink
      c.fillText(exact ? cap.label : '•', 0, 0)
      c.restore()
    }
  c.restore()
  c.save()
  c.translate(mx, my)
  box(c, -0.179, -0.169, 0.358, 0.385, 0.16, '#38202938')
  box(c, -0.18, -0.207, 0.36, 0.402, 0.163, ink)
  box(c, -0.158, -0.19, 0.316, 0.352, 0.144, base)
  for (let i = 0; i < 2; i++)
    box(
      c,
      i ? 0.007 : -0.155,
      -0.18 + (pressed & (i ? 4 : 1) ? 0.025 : 0),
      0.148,
      0.234,
      0.07,
      pressed & (i ? 4 : 1) ? accent : key,
    )
  box(c, -0.039, -0.023, 0.078, 0.141, 0.04, ink)
  box(c, -0.024, -0.01, 0.048, 0.105, 0.024, pressed & 2 ? accent : base)
  for (let i = 0; i < 3; i++) box(c, -0.022, (i + ((frame.wheel + 1) % 1)) * 0.03, 0.044, 0.009, 0.004, ink)
  if (alpha && settings.ring && frame.clickAge < 0.32) {
    c.globalAlpha *= (1 - frame.clickAge / 0.32) * alpha
    c.strokeStyle = frame.button === 'right' ? '#6498ff' : accent
    c.lineWidth = 0.021
    c.beginPath()
    c.arc(
      frame.button === 'left' ? -0.082 : frame.button === 'right' ? 0.082 : 0,
      0.02,
      0.045 + frame.clickAge * 0.68,
      0,
      Math.PI * 2,
    )
    c.stroke()
  }
  c.restore()
  return shape
}

export function paintFeedback(
  c: Ctx,
  id: Board,
  f: ComputerFrame,
  pos: ReturnType<typeof layout>,
  effects: MascotEffects,
  heat: number,
) {
  if (effects === 'off') return
  const [ink, , key, accent, highlight] = palettes[id]
  const dark = id === 'gaming' || id === 'terminal'
  const cap = caps[f.last]
  const alpha = effects === 'subtle' ? 0.55 : 1
  // 在爪尖下方再描一道亮边，窄键不会被肉垫完全挡住。
  if (f.flashAge < 0.17 && f.settings.sparks) {
    c.save()
    c.translate(pos.bx + keyX(cap), pos.by + keyY(cap))
    c.globalAlpha *= alpha * (1 - f.flashAge / 0.17)
    c.strokeStyle = accent
    c.lineWidth = 0.026
    c.lineCap = 'round'
    const count = f.settings.combo && heat > 0.6 ? 8 : 4
    // 同一组火花共享线宽和颜色，合并成一次描边。
    const r = 0.083 + f.flashAge * 0.4
    c.beginPath()
    for (let i = 0; i < count; i++) {
      c.rotate((2 * Math.PI) / count)
      c.moveTo(0, r)
      c.lineTo(0, r + 0.042)
    }
    c.stroke()
    c.restore()
  }
  if (!f.settings.bubbles) return
  const color = capColors[f.settings.capColor]
  for (let n = f.stamps.length - 1; n >= 0; n--) {
    const stamp = f.stamps[n]
    const target = caps[stamp.index] ?? cap
    const age = (f.now - stamp.at) * f.settings.capSpeed / 100
    const fan = n === 0 ? 0 : (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.075
    const x = Math.max(pos.bx + 0.08, Math.min(pos.bx + width - 0.08, pos.bx + keyX(target) + fan))
    const y = pos.by + keyY(target) - 0.08 - age * 0.42 - n * 0.055
    const scale = 0.78 + 0.22 * Math.min(1, age * 18) + 0.1 * Math.sin(Math.PI * Math.min(1, age * 9))
    c.save()
    c.globalAlpha *= alpha * Math.max(0, Math.min(1, (0.72 - age) * 3.8)) * (1 - n * 0.16)
    c.translate(x, y)
    const zoom = scale * f.settings.capSize / 10000
    c.scale(zoom, zoom)
    if (stamp.label === '•') {
      c.beginPath()
      c.arc(0, 0, 4.2, 0, Math.PI * 2)
      c.fillStyle = color || accent
      c.fill()
      c.lineWidth = 2.2
      c.strokeStyle = ink
      c.stroke()
    } else {
      c.font = '800 13.5px system-ui'
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      c.lineJoin = 'round'
      c.lineWidth = 3.6
      c.strokeStyle = ink
      c.strokeText(stamp.label, 0, 0, 20)
      c.fillStyle = color || (dark ? highlight : key)
      c.fillText(stamp.label, 0, 0, 20)
    }
    c.restore()
  }
}
