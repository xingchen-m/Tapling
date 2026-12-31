import type { HandTarget } from '../../surfaces/types'
import type { MascotSnapshot } from '../../brain'
import type { Moment } from '../../actions/moments'
import type { ActionIntent } from '../../actions/intent'
import type { Point } from '../../../../shared/types'
import { inside, contains, type Ctx } from '../../standard/atlas'
import type { StandardPaint } from '../../standard/coat'
import { armAt, paintArm } from '../../standard/mouse'
import { nearestHand } from '../../standard/keys'
import { rim } from '../../surfaces/plane'
import { raised } from './raised'
import { facePose, posed } from './posed'
import type { PawPose } from '../../actions/pastimes/art'
import { applyMatrix, keyPaw, type BendPose } from '../bend'
import { frames } from '../../standard/atlas.json'

// 每只手只绑定一次绘制和命中。behind 表示使用身体坐标，随身体一起被桌沿遮挡。
export interface Hand {
  behind: boolean
  shoulder: boolean | 'palm'
  draw(ctx: Ctx): void
  hit(x: number, y: number): boolean
}

interface HandPlan {
  art: StandardPaint
  body: DOMMatrix
  slideY: number
  snap: MascotSnapshot
  intent: ActionIntent
  moment?: Moment
  props?: { left: PawPose; right: PawPose }
  flipped: boolean
  bend?: BendPose
}

export function handFor(label: 'left' | 'right', target: HandTarget, plan: HandPlan): Hand {
  const { art, body, snap, moment, props, intent } = plan
  const left = label === 'left'
  const side = left !== plan.flipped ? 'left' : 'right'
  const owner = intent[side]
  if (owner === 'drag' || owner === 'gesture') {
    const lift = owner === 'drag' ? 0.45 : snap.cat[side]
    return raised(art, left, lift, snap.cat.sway)
  }
  if (owner === 'moment' && moment) {
    if (moment.kind === 'hello') return raised(art, left, moment.reach, (moment.x - 0.59) * 12)
    return posed(art, left, facePose(moment))
  }
  if (owner === 'grip' && props) return posed(art, left, props[label], body)
  if (!left && plan.bend?.frame.paw) {
    const behind = plan.bend.p < 0
    const tile = behind ? frames.up : frames['hand/1']
    const matrix = keyPaw(plan.bend, body)
    const inverse = matrix.inverse()
    return {
      behind, shoulder: false,
      draw(ctx) {
        ctx.save()
        applyMatrix(ctx, matrix)
        if (behind) art.paint(ctx, tile)
        else art.paintHeld(ctx, tile, inverse.multiply(body), true)
        ctx.restore()
      },
      hit(x, y) {
        const p = inverse.transformPoint({ x, y })
        return inside(tile, p.x, p.y)
      },
    }
  }
  if (target.kind === 'up') return raised(art, left, 0, 0)
  if (target.kind === 'strike') {
    target = left ? strikePose(target) : { kind: 'key', tile: nearestHand(target.x, target.y) }
  }
  if (target.kind === 'key') {
    const tile = target.tile
    return {
      behind: false, shoulder: false,
      draw: ctx => art.paint(ctx, tile),
      hit: (x, y) => inside(tile, x, y),
    }
  }
  // 躲猫猫被打断时键盘立即响应，鼠标爪等身体升回桌沿再落下，避免肩根被压折。
  if (plan.slideY > 6) return raised(art, left, 0, 0)
  const arm = armAt(target.fx, target.fy, body)
  return {
    behind: false, shoulder: false,
    draw: ctx => paintArm(ctx, arm, art, body),
    hit: (x,y) => contains(arm.fill, x, y),
  }
}

// 双爪桌面的左手沿用 P0 的完整弧线，只把面板落点映射到已验证的鼠标行程。
// 桌沿方向控制横向位移，纵深控制探手量。外侧按键由键光指示，不拉直肩根。
export function strikePose({ x, y }: Point) {
  const lateral = x - 158
  const depth = y - rim(x) - 40
  return {
    kind: 'curve' as const,
    fx: Math.max(0.13, Math.min(0.87, 0.5 + lateral / 240 + depth / 170)),
    fy: Math.max(0.21, Math.min(0.79, 0.5 + lateral / 390 - depth / 115)),
  }
}
