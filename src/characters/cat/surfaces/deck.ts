import { sheet, type Ctx } from '../standard/atlas'
import { box, inPanel, plane, rim } from './plane'
import type { HandTarget, Surface } from './types'

// 双手设备都贴合相同的透视平面。控制面板和下沿的厚度一起计入命中。
export const panel = plane(48, rim(48))
export const width = 530
const height = 82, radius = 12
const margin = 4
const cache = new Map<string, HTMLCanvasElement>()

function layer(id: string, paint: (ctx: Ctx) => void) {
  const stored = cache.get(id)
  if (stored) return stored
  const ctx = sheet((width + 2 * margin) * 2, (height + 2 * margin) * 2)
  ctx.scale(2, 2)
  ctx.translate(margin, margin)
  paint(ctx)
  cache.set(id, ctx.canvas)
  return ctx.canvas
}

export function housing(ctx: Ctx, top: string | CanvasGradient, base = '#453f5c', ink = '#272336') {
  ctx.strokeStyle = ink
  ctx.lineWidth = 5.6
  box(ctx, 0, 11, width, height - 11, radius, base)
  ctx.stroke()
  box(ctx, 0, 0, width, height - 11, radius, top)
  ctx.stroke()
}

export function strike(x: number, y: number): HandTarget {
  const tip = panel.project(x, y)
  return { kind: 'strike', x: tip.x, y: tip.y }
}

// 0..6 和 7..13 是两只爪的七个分区。定位到分区中央，防止反变换的像素误差串到邻区。
export const zoneX = (key: number) => (key + 0.5) / 7 - 1

export function deck(
  id: string, left: HandTarget, right: HandTarget,
  paint: (ctx: Ctx) => void, animate: (ctx: Ctx) => void,
  keyAt: (x: number, y: number) => number | undefined,
): Surface {
  return {
    left, right,
    draw(ctx) {
      ctx.save()
      panel.apply(ctx)
      const image = layer(id, paint)
      ctx.drawImage(image, -margin, -margin, image.width / 2, image.height / 2)
      animate(ctx)
      ctx.restore()
    },
    hit(x, y) {
      const p = panel.local(x, y)
      if (!inPanel(p.x, p.y, width, height, radius)) return
      const key = keyAt(p.x, p.y)
      return key === undefined ? {} : { nx: zoneX(key) }
    },
  }
}
