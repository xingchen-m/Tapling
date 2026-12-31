import type { RenderOptions } from '../renderer'
import type { MascotSnapshot } from '../brain'
import type { MascotVfx } from '../effects'
import { capes, hats, neckwear } from '../outfits/wardrobe'
import type { Clothes } from '../standard/portrait'
import type { Posture } from './posture'

// 惯性只施加到衣物末端。佩戴点固定在头部坐标系，前后图层共用同一份姿态。
export function wear(snap: MascotSnapshot, opts: RenderOptions, vfx: MascotVfx, posture: Posture): Clothes {
  const { pose, breath, touch } = posture
  const { time, dragVx = 0, dragVy = 0, outfit } = opts
  const motion = pose.y + breath
  const swing = -pose.tilt + Math.max(-0.5, Math.min(0.5, dragVx * 0.3))
  const effects = opts.reducedMotion ? 'off' : outfit?.effects ?? 'full'
  const hatItem = outfit && outfit.hat !== 'none' ? hats[outfit.hat] : undefined
  const neckItem = outfit && outfit.scarf !== 'none' ? neckwear[outfit.scarf] : undefined
  const capeItem = outfit && outfit.cape !== 'none' ? capes[outfit.cape] : undefined
  const hat = hatItem
    ? { ...hatItem, tilt: 0.28 + (touch?.hat ?? 0), swing: 0, secondary: 0 }
    : null
  if (hat && !opts.reducedMotion) {
    Object.assign(hat, vfx.headwear.sample(time, swing + motion * 2.4 + dragVy * 0.35))
  } else vfx.headwear.reset()
  const scarf = neckItem ? { ...neckItem, x: 299, tilt: 0.18, tailY: -32 } : null
  if (scarf && !opts.reducedMotion) {
    const lift = swing + dragVy * 0.4 + motion * 2.8
    scarf.tailY -= 34 * vfx.scarf.sample(time, lift)
  } else vfx.scarf.reset()
  const cape = capeItem
    ? {
        ...capeItem,
        x: 309,
        tilt: 0.18,
        flutter: 0,
        thrust: effects === 'off' ? 0 : snap.pressure * (effects === 'full' ? 1 : 0.4),
      }
    : null
  if (cape && !opts.reducedMotion) {
    cape.flutter = vfx.cape.sample(time * 0.74, swing * 0.58 + dragVy * 0.28 + motion * 3.2)
  } else vfx.cape.reset()
  return { hat, cape, scarf }
}
