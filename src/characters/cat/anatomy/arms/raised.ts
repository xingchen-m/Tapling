import { frames } from '../../standard/atlas.json'
import { inside, sheet, type Ctx } from '../../standard/atlas'
import type { StandardPaint } from '../../standard/coat'

const leftPalms = new WeakMap<StandardPaint, HTMLCanvasElement>()

// P1 确认的抬掌。沿桌沿平移 246 × 43，不镜像肉垫。只在换肤时做一次掌根渐隐。
function leftPalm(art: StandardPaint) {
  const cached = leftPalms.get(art)
  if (cached) return cached
  const { w, h, x, y } = frames.up
  const ctx = sheet(w, h)
  art.paint(ctx, frames.up, 0, 0)
  ctx.translate(246 - x, 43 - y)
  const fade = ctx.createLinearGradient(190, 141, 197, 160)
  fade.addColorStop(0, '#0000')
  fade.addColorStop(1, '#000')
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = fade
  ctx.fill(new Path2D('M190 135 L207 149 L224 150 L222 187 L152 187 L152 174 Q187 172 190 135'))
  leftPalms.set(art, ctx.canvas)
  return ctx.canvas
}

export function raised(art: StandardPaint, left: boolean, lift: number, sway: number) {
  const dx = left ? -246 : 0, dy = left ? -43 : 0
  const x = 423 + dx, y = 220 + dy
  const scale = 1 + lift * 0.19
  const m = lift ? new DOMMatrix().translateSelf(x + 15 * sway * lift, y - 23 * lift)
    .rotateSelf((left ? -1 : 1) * (13 * sway - 7) * lift)
    .scaleSelf(scale).translateSelf(-x, -y) : undefined
  let inverse: DOMMatrix | undefined
  return {
    behind: true,
    shoulder: lift > 0.2 ? true : 'palm' as const,
    draw(ctx: Ctx) {
      if (m) {
        ctx.save()
        ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f)
      }
      if (left) ctx.drawImage(leftPalm(art), frames.up.x + dx, frames.up.y + dy)
      else art.paint(ctx, frames.up)
      if (m) ctx.restore()
    },
    hit(x: number, y: number) {
      if (m) {
        const local = (inverse ??= m.inverse()).transformPoint({ x, y })
        x = local.x
        y = local.y
      }
      return inside(frames.up, x - dx, y - dy)
    },
  }
}
