import type { Atlas } from '../standard/atlas'
import { inside } from '../standard/atlas'
import { frames } from '../standard/atlas.json'
import { keyboard, labels, mouse, mouseButtonAt, tabletop } from '../standard/devices'
import { boardPoint, hitKey, pressedHand } from '../standard/keys'
import { armAt } from '../standard/mouse'
import { typingSurface } from './workstation'
import { companion, table } from './base'
import { variantSurface } from './variants'
import type { Surface, SurfaceState } from './types'

// 经典键鼠的 15 个键、鼠标位移和手臂采样均沿用已确认的 P0。
function classic({ image }: Atlas, state: SurfaceState): Surface {
  const { device, reduced, alpha, heat } = state
  const mirror = device.settings.right
  const fx = 0.5 + (reduced ? 0 : device.x * (mirror ? -0.5 : 0.5))
  const fy = 0.5 + (reduced ? 0 : device.y * 0.5)
  const pos = armAt(fx, fy)
  return {
    left: { kind: 'mouse', fx, fy },
    right: device.contact >= 0 ? { kind: 'key', tile: pressedHand(device.contact, mirror) } : { kind: 'up' },
    draw(ctx) {
      tabletop(ctx, image)
      mouse(ctx, image, device, pos, alpha)
      keyboard(ctx, image, device, alpha, heat)
    },
    feedback(ctx) {
      labels(ctx, device, alpha)
    },
    hit(x,y) {
      const point = mirror ? boardPoint(x, y) : { x, y }
      const key = hitKey(point.x, point.y)
      if (key !== undefined) return { device: key }
      const mx = x - pos.x, my = y - pos.y
      if (inside(frames.mouse, mx, my)) return { device: mouseButtonAt(mx, my, mirror) }
      if (inside(frames.desk, x,y) || inside(frames.board, point.x, point.y)) return {}
    },
  }
}

export function surface(atlas: Atlas, state: SurfaceState): Surface {
  const { desk } = state
  if (state.mode === 'companion') return companion(state)
  if (state.mode === 'typing') return typingSurface(state)
  if (desk === 'computer') return classic(atlas, state)
  if (desk === 'wood' || desk === 'bongo') return table(desk, state)
  return variantSurface(state)
}
