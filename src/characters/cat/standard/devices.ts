import type { ComputerFrame } from '../desktop/controller'
import type { MouseButton } from '../../../shared/types'
import { paintStamps } from '../desktop/stamp'
import { drawTile, sheet, type Ctx } from './atlas'
import { frames } from './atlas.json'
import { keyFor, keys, reflection } from './keys'
import type { armAt } from './mouse'

let anonymous: HTMLCanvasElement | undefined
function privacyMask(image: HTMLImageElement) {
  if (anonymous) return anonymous
  const c = sheet(image.naturalWidth, image.naturalHeight)
  c.drawImage(image, 0, 0)
  c.globalCompositeOperation = 'source-in'
  c.fillStyle = '#64e9ff'
  c.fillRect(0, 0, image.naturalWidth, image.naturalHeight)
  anonymous = c.canvas
  return anonymous
}

export function tabletop(ctx: Ctx, image: HTMLImageElement) {
  drawTile(ctx, image, frames.desk)
}

export function keyboard(ctx: Ctx, image: HTMLImageElement, f: ComputerFrame, alpha: number, heat: number) {
  ctx.save()
  if (f.settings.right) {
    const m = reflection
    ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f)
  }
  drawTile(ctx, image, frames.board)
  if (f.settings.depress) {
    for (const { index, pressure, exact } of f.lit) {
      const key = keyFor(index)
      ctx.save()
      ctx.globalAlpha *= pressure
      // 匿名分区和没有独立键帽的输入不冒充某个具体字母。
      if (exact && key.index === index) drawTile(ctx, image, key.light)
      else {
        drawTile(ctx, privacyMask(image), key.light)
        ctx.fillStyle = '#fff'
        ctx.beginPath()
        ctx.arc(key.x, key.y, 4, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
  }
  const { x, y } = keyFor(f.last)
  if (alpha && f.settings.ripple && f.flashAge < 0.36) {
    ctx.save()
    ctx.clip(boardOutline())
    ctx.globalAlpha *= alpha * (1 - f.flashAge / 0.36) * 0.65
    ctx.strokeStyle = '#23c2e2'
    ctx.lineWidth = 5 + (f.settings.combo ? heat * 6 : 0)
    ctx.beginPath()
    ctx.arc(x, y, 14 + 330 * f.flashAge, 0, 2 * Math.PI)
    ctx.stroke()
    ctx.restore()
  }
  if (alpha && f.settings.sparks && f.sparkAge < 0.17) {
    const count = f.settings.combo && heat > 0.6 ? 8 : 4
    const radius = 19 + f.sparkAge * 86
    ctx.globalAlpha *= alpha * (1 - f.sparkAge / 0.17)
    ctx.translate(x, y)
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#11badb'
    ctx.beginPath()
    for (let i = 0; i < count; i++) {
      ctx.rotate(2 * Math.PI / count)
      ctx.moveTo(0, radius)
      ctx.lineTo(0, radius + 11)
    }
    ctx.stroke()
  }
  ctx.restore()
}

let outline: Path2D | undefined
function boardOutline() {
  if (outline) return outline
  outline = new Path2D()
  for (const { x, y, light } of keys) {
    const w = light.w * 0.43, h = light.h * 0.44
    outline.moveTo(x - w + h * 0.42, y - h - w * 0.205)
    outline.lineTo(x + w + h * 0.42, y - h + w * 0.205)
    outline.lineTo(x + w - h * 0.42, y + h + w * 0.205)
    outline.lineTo(x - w - h * 0.42, y + h - w * 0.205)
    outline.closePath()
  }
  return outline
}

// 原图的按键分界沿 (28,72) 到 (46,49)。外层翻面时保持与全键盘工位一致的左右键语义。
const wheel = { x: 37, y: 60 }
const buttons = { left: { x: 52, y: 68 }, middle: wheel, right: { x: 32, y: 46 } }
function physicalButton(button: MouseButton, mirror: boolean) {
  if (!mirror || button === 'middle') return button
  return button === 'left' ? 'right' : 'left'
}

export function mouseButtonAt(x: number, y: number, mirror: boolean): MouseButton {
  const gap = x - wheel.x + (y - wheel.y) * 0.76
  return physicalButton(Math.abs(gap) < 6 ? 'middle' : gap > 0 ? 'left' : 'right', mirror)
}

export function mouse(ctx: Ctx, image: HTMLImageElement, f: ComputerFrame, pos: ReturnType<typeof armAt>, alpha: number) {
  ctx.save()
  ctx.translate(pos.x, pos.y)
  drawTile(ctx, image, frames.mouse)
  const mirror = f.settings.right
  if (f.pressed & (mirror ? 4 : 1)) drawTile(ctx, image, frames.mouse_left)
  if (f.pressed & (mirror ? 1 : 4)) drawTile(ctx, image, frames.mouse_right)
  // 中键落在滚轮上。原图的 mouse_side 属于侧键，不能用来表示中键。
  const middle = f.pressed & 2
  if (middle || f.wheel) {
    ctx.strokeStyle = middle ? '#64e9ff' : '#25bddf'
    ctx.lineWidth = middle ? 7 : 3.5
    ctx.lineCap = 'round'
    ctx.beginPath()
    const delta = middle ? 0 : f.wheel * 7
    const length = middle ? 5 : 3
    ctx.moveTo(wheel.x + (delta - length) * 0.76, wheel.y - delta + length)
    ctx.lineTo(wheel.x + (delta + length) * 0.76, wheel.y - delta - length)
    ctx.stroke()
  }
  if (alpha && f.settings.ring && f.clickAge < 0.32) {
    ctx.globalAlpha *= (1 - f.clickAge / 0.32) * alpha
    ctx.strokeStyle = '#43d9fa'
    ctx.lineWidth = 4
    ctx.beginPath()
    const point = buttons[physicalButton(f.button, mirror)]
    ctx.arc(point.x, point.y, 9 + 157 * f.clickAge, 0, 2 * Math.PI)
    ctx.stroke()
  }
  ctx.restore()
}

export function labels(ctx: Ctx, f: ComputerFrame, alpha: number) {
  paintStamps(ctx, f, alpha, 296, '#323443', '#64e9ff', '#fff')
}
