import type { DeskHitTest, MascotHit } from '../../../engine/geometry'
import type { Surface } from '../surfaces/types'
import { frames } from '../standard/atlas.json'
import { contains, inside } from '../standard/atlas'
import type { Clothes } from '../standard/portrait'
import type { Hand } from './arms'
import type { BendPose } from './bend'
import { rim } from '../surfaces/plane'

interface Layers {
  viewport: DOMMatrix
  world: DOMMatrix
  body: DOMMatrix
  flipped: boolean
  surface: Surface
  left: Hand
  right: Hand
  hat: Clothes['hat']
  prop?: Path2D
  bend?: BendPose
}

// 投影只在首次点击或悬停时求逆。路径都来自已经画出的这一帧，下一次输入不会改写它们。
export function hitTest(frame: Layers): DeskHitTest {
  let inverse: DOMMatrix | undefined
  let head: DOMMatrix | undefined
  const { viewport, world, body, flipped, surface, left, right, hat, prop, bend } = frame
  let face: DOMMatrix | undefined
  let crown: DOMMatrix | undefined
  return (px, py): MascotHit => {
    const { x, y } = (inverse ??= world.inverse().multiply(viewport)).transformPoint({ x: px, y: py })
    const nx = (x - 300) / (flipped ? -224 : 224), ny = (y - 151) / 224
    const front = (!left.behind && left.hit(x,y)) || (!right.behind && right.hit(x,y))
    if (prop && (front || contains(prop, x, y))) return { zone: 'body', nx, ny }
    const tap = prop ? undefined : surface.hit(x, y)
    // 键被按住时仍能再次点击该键。其余掌背优先响应击掌。
    if (tap?.device !== undefined || tap?.nx !== undefined)
      return { zone: 'play', device: tap.device, strike: true, nx: tap.nx ?? nx, ny }
    if (front) return { zone: 'play', part: 'paw', nx, ny }
    if (tap) return { zone: 'play', nx, ny }
    if (y > rim(x)) return { zone: 'none', nx, ny }
    const p = (head ??= body.inverse()).transformPoint({ x,y })
    if ((left.behind && left.hit(p.x,p.y)) || (right.behind && right.hit(p.x,p.y)))
      return { zone: 'play', part: 'paw', nx, ny }
    const h = hat && bend ? (crown ??= bend.hat.inverse()).transformPoint(p) : p
    if (hat && Math.abs(h.x - hat.x) < hat.radius && h.y < hat.y + 12 && h.y > hat.y - hat.radius)
      return { zone: 'head', part: 'hat', nx, ny }
    if (!(bend ? contains(bend.area, p.x, p.y) : inside(frames.body, p.x, p.y))) return { zone: 'none', nx, ny }
    const local = bend ? (face ??= bend.face.inverse()).transformPoint(p) : p
    const hx = local.x - 292, hy = local.y - 150 - hx * 0.28
    if (hy > 38) return { zone: 'body', nx, ny }
    const part = Math.hypot(hx,hy) < 25 ? 'nose'
      : hy < -64 && Math.abs(hx) > 25 ? 'ear'
      : hy > -12 && Math.abs(hx) > 55 ? 'cheek' : 'forehead'
    return { zone: 'head', part, nx, ny }
  }
}
