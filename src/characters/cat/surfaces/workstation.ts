import { board, hitComputer, hitKeyboard, isFullDesk, keycaps, layout, mouseBody, mouseButtons, mousePad, mouseTarget, type FullDesk } from '../desktop/computer'
import type { ComputerFrame } from '../desktop/controller'
import { paintStamps } from '../desktop/stamp'
import { sheet, type Ctx } from '../standard/atlas'
import { armAt } from '../standard/mouse'
import { box, plane, rim, slope } from './plane'
import type { HandTarget, Surface, SurfaceState } from './types'
import { zoneCap } from '../../../engine/input/keys'
import type { Point } from '../../../shared/types'
import { rimLine } from './base'

const palettes = {
  rgb: ['#272336', '#282436', '#fffaff', '#ffffff', '#9dfaff'],
  hacker: ['#0b1715', '#143228', '#162d26', '#91ffba', '#49ffa5'],
  computer: ['#241f24', '#c6bec5', '#fffaff', '#ff99ae', '#ffd6eb'],
  rose: ['#80495e', '#edafbf', '#fff2f1', '#fe6b97', '#ffd6eb'],
  office: ['#495466', '#b3c0cd', '#f6faff', '#56b3ed', '#bae4ff'],
  gaming: ['#211f44', '#38365c', '#5a5981', '#fd76df', '#6ff4fa'],
  terminal: ['#112c2a', '#21423c', '#325951', '#56ffae', '#9fffe3'],
} as const
type Palette = keyof typeof palettes
type Layout = ReturnType<typeof layout>
type Keyboard = { mat: ReturnType<typeof plane>; keys: Point[] }
const backgrounds = new Map<Palette, HTMLCanvasElement>()

// 静态键盘仅生成一次，镜像时使用同一份位图。动态覆盖层和点击都取 keycaps 的布局。
function background(id: Palette) {
  const cached = backgrounds.get(id)
  if (cached) return cached
  const [ink, base, key, accent, light] = palettes[id]
  const ctx = sheet(board.w * 2, board.h * 2)
  ctx.scale(2, 2)
  box(ctx, 0, 0, board.w, board.h, board.r, ink)
  box(ctx, 3, 4, board.w - 6, board.h - 6, board.r - 2, base)
  ctx.font = '700 9px system-ui'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const dark = id === 'gaming' || id === 'terminal' || id === 'hacker'
  for (const cap of keycaps) {
    const x = cap.x - cap.w / 2, y = cap.y - cap.h / 2
    const special = cap.label === 'esc' || cap.label === '↵'
    const border = id === 'gaming' ? 'hsl(' + (cap.x * 0.78 + cap.y * 2) + ' 95% 72%)'
      : id === 'hacker' ? '#23825b' : ink
    const fill = id === 'rgb' ? 'hsl(' + (cap.x * 1.1 + cap.y * 2) + ' 86% 68%)'
      : special ? accent : key
    box(ctx, x, y, cap.w, cap.h, 2.7, border)
    box(ctx, x + 0.8, y + 1.7, cap.w - 1.6, cap.h - 2.2, 2.3, fill)
    ctx.fillStyle = dark && !special ? light : ink
    ctx.fillText(cap.label, cap.x, cap.y + 0.6)
  }
  backgrounds.set(id, ctx.canvas)
  return ctx.canvas
}

function keyboard(ctx: Ctx, id: Palette, pos: Keyboard, f: ComputerFrame, alpha: number, heat: number) {
  const [ink, , , accent, light] = palettes[id]
  ctx.save()
  pos.mat.apply(ctx)
  ctx.drawImage(background(id), 0, 0, board.w, board.h)
  if (alpha && f.settings.ripple && f.flashAge < 0.36) {
    const cap = keycaps[f.last]
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(4, 4, board.w - 8, board.h - 8, 7)
    ctx.clip()
    ctx.globalAlpha *= alpha * (1 - f.flashAge / 0.36) * 0.64
    ctx.strokeStyle = id === 'gaming' ? light : accent
    ctx.lineWidth = 6 + heat * 9
    ctx.beginPath()
    ctx.arc(cap.x, cap.y, 12 + f.flashAge * 525, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }
  if (f.settings.depress && f.lit.length) {
    ctx.font = '800 10px system-ui'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const opacity = ctx.globalAlpha
    for (const { index, pressure, exact } of f.lit) {
      const cap = keycaps[index]
      ctx.globalAlpha = opacity * pressure
      box(ctx, cap.x - cap.w / 2, cap.y - cap.h / 2, cap.w, cap.h, 2.5, ink)
      box(ctx, cap.x - cap.w / 2 + 0.7, cap.y - cap.h / 2 + 0.7, cap.w - 1.4, cap.h - 2, 2.2, accent)
      ctx.fillStyle = ink
      ctx.fillText(exact ? cap.label : '•', cap.x, cap.y - 0.4)
    }
  }
  ctx.restore()
}

function mouse(ctx: Ctx, id: FullDesk, pos: Layout, f: ComputerFrame, alpha: number) {
  const [ink, base, key, accent, light] = palettes[id]
  ctx.save()
  mousePad.mat.apply(ctx)
  box(ctx, 0, 0, mousePad.w, mousePad.h, mousePad.r, ink)
  box(ctx, 3, 3, mousePad.w - 6, mousePad.h - 7, mousePad.r - 3, base)
  ctx.restore()
  ctx.save()
  pos.mouse.apply(ctx)
  const { w, h, r } = mouseBody
  box(ctx, -w / 2, -h / 2 + 5, w, h, r, '#38202938')
  box(ctx, -w / 2, -h / 2, w, h, r, ink)
  box(ctx, -w / 2 + 4, -h / 2 + 4, w - 8, h - 8, r - 4, base)
  ctx.clip()
  for (const side of ['left', 'right'] as const) {
    const down = f.pressed & (side === 'left' ? 1 : 4)
    box(ctx, mouseButtons[side] - 14.5, -3 + (down ? 3 : 0), 29, 43, 6, down ? accent : key)
  }
  box(ctx, -6, 3, 12, 25, 6, ink)
  box(ctx, -4, 5, 8, 20, 4, f.pressed & 2 ? accent : base)
  for (let i = 0; i < 3; i++)
    box(ctx, -3, 7 + (i + ((f.wheel + 1) % 1)) * 5.2, 6, 1.5, 0.7, ink)
  if (id === 'gaming') box(ctx, -15, 32, 30, 3, 1.5, light)
  ctx.restore()
  if (alpha && f.settings.ring && f.clickAge < 0.32) {
    ctx.save()
    pos.mouse.apply(ctx)
    ctx.globalAlpha *= (1 - f.clickAge / 0.32) * alpha
    ctx.strokeStyle = f.button === 'right' ? '#6498ff' : accent
    ctx.lineWidth = 4.5
    ctx.beginPath()
    ctx.arc(mouseButtons[f.button], 18, 10 + f.clickAge * 160, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }
}

function sparks(ctx: Ctx, id: Palette, pos: Keyboard, f: ComputerFrame, alpha: number, heat: number) {
  if (alpha && f.settings.sparks && f.sparkAge < 0.17) {
    const point = pos.keys[f.last]
    ctx.save()
    ctx.translate(point.x, point.y)
    ctx.globalAlpha *= alpha * (1 - f.sparkAge / 0.17)
    ctx.strokeStyle = palettes[id][3]
    ctx.lineWidth = 4.8
    ctx.lineCap = 'round'
    const count = heat > 0.6 ? 8 : 4
    const r = 16 + f.sparkAge * 80
    ctx.beginPath()
    for (let i = 0; i < count; i++) {
      ctx.rotate((2 * Math.PI) / count)
      ctx.moveTo(0, r)
      ctx.lineTo(0, r + 9)
    }
    ctx.stroke()
    ctx.restore()
  }
}

export function workstation(state: SurfaceState, id: FullDesk): Surface {
  const { device, reduced } = state
  const [ink, , key, accent, light] = palettes[id]
  const alpha = reduced ? 0 : state.alpha
  const heat = device.settings.combo ? state.heat : 0
  const left = mouseTarget(device, reduced)
  const pos = layout(armAt(left.fx, left.fy), device.settings.right)
  return {
    left,
    right: device.contact < 0 ? { kind: 'up' } : pos.keyboard.keys[device.contact].hand,
    draw(ctx) {
      ctx.save()
      ctx.strokeStyle = palettes[id][0]
      ctx.lineWidth = 7
      ctx.beginPath()
      ctx.moveTo(0, rim(0))
      ctx.lineTo(612, rim(612))
      ctx.stroke()
      mouse(ctx, id, pos, device, alpha)
      keyboard(ctx, id, pos.keyboard, device, alpha, heat)
      sparks(ctx, id, pos.keyboard, device, alpha, heat)
      ctx.restore()
    },
    feedback: ctx => paintStamps(ctx, device, alpha, 222, ink, accent,
      id === 'gaming' || id === 'terminal' ? light : key, pos.keyboard.keys),
    hit: (x, y) => hitComputer(pos, x, y),
  }
}

// 键盘在桌沿上展开，键心、点击与光效共用一个投影。只变换设备，爪子仍按 P0 的原尺寸落下。
const scale = 530 / board.w
const typingBoards = [1, -1].map(direction => {
  // 镜像时抵消角色的水平翻转，让键帽、按键顺序和浮字保持可读。
  const x = direction === 1 ? 54 : 584
  const mat = plane(x, rim(x) + 3, direction * scale, direction * slope * scale)
  return { mat, keys: keycaps.map(k => mat.project(k.x, k.y)) }
})
const homeLeft = zoneCap('leftMid'), homeRight = zoneCap('rightMid')

export function typingSurface({ desk, device, play, reduced, alpha, heat }: SurfaceState): Surface {
  const id = desk === 'rgb' || desk === 'hacker' || isFullDesk(desk) ? desk : 'computer'
  const [ink, , key, accent, light] = palettes[id]
  const mirrored = device.settings.right
  const typingBoard = typingBoards[Number(mirrored)]
  const fx = reduced ? 0 : alpha
  const power = device.settings.combo ? heat : 0
  // 鼠标、滚轮或节奏预演不产生真实键名，只在对应的默认键位展示拍击。
  let frame = device
  function target(index: number, home: number, press: number): HandTarget {
    if (index < 0) {
      if (press < 0.35) return { kind: 'up' }
      index = home
      if (frame === device) frame = { ...device, lit: [...device.lit] }
      frame.lit.push({ index, pressure: press, exact: false })
    }
    const { x, y } = typingBoard.keys[index]
    return { kind: 'strike', x, y }
  }
  const left = target(device.leftContact, homeLeft, play.left.press)
  const right = target(device.rightContact, homeRight, play.right.press)
  return {
    left: mirrored ? right : left, right: mirrored ? left : right,
    draw(ctx) {
      rimLine(ctx)
      keyboard(ctx, id, typingBoard, frame, fx, power)
      sparks(ctx, id, typingBoard, device, fx, power)
    },
    feedback: ctx => paintStamps(ctx, device, fx, 222, ink, accent,
      id === 'gaming' || id === 'terminal' || id === 'hacker' ? light : key),
    hit: (x, y) => hitKeyboard(typingBoard.mat, x, y),
  }
}
