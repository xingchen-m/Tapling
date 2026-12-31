import type { PawPose } from '../actions/pastimes/art'
import { pastimes } from '../actions/pastimes'
import { PropArt } from '../actions/pastimes/art'
import type { PastimeFrame } from '../actions/pastimes/timeline'

// 把道具局部坐标旋转到 P0 桌面。绘制和命中沿用同一组系数。
const desk = { a: 213, b: 38, c: -38, d: 213, e: 299, f: 141 }
const restLeft = { x: 202, y: 228, turn: 0.88 }
const restRight = { x: 368, y: 252, turn: -0.83 }

function approach(from: PawPose, to: PawPose, amount: number) {
  if (amount === 1) return to
  return {
    x: from.x + (to.x - from.x) * amount,
    y: from.y + (to.y - from.y) * amount,
    turn: from.turn + (to.turn - from.turn) * amount,
  }
}

// 道具不持有手臂对象。即使没有画布也可采样姿态，退场的道具不再占用爪子和命中。
export function planProps({ kind, progress, amount, returning }: PastimeFrame) {
  const pose = pastimes[kind](progress)
  const placement = pose.offset
    ? { ...desk, e: desk.e + pose.offset.x, f: desk.f + pose.offset.y }
    : desk
  return {
    lift: pose.lift ?? 0,
    blink: returning ? 0 : (pose.blink ?? 0) * amount,
    left: approach(restLeft, pose.left, amount),
    right: approach(restRight, pose.right, amount),
    mouth: returning ? 0 : (pose.mouth ?? 0) * amount,
    draw(ctx: CanvasRenderingContext2D) {
      const hit = new Path2D()
      if (!amount) return hit
      ctx.save()
      ctx.transform(desk.a, desk.b, desk.c, desk.d, placement.e, placement.f)
      ctx.globalAlpha *= amount
      if (returning) {
        ctx.translate((amount - 1) * 0.85, (1 - amount) * 0.16)
        ctx.scale(0.6 + 0.4 * amount, 0.6 + 0.4 * amount)
        ctx.globalAlpha *= 0.55
      }
      const art = new PropArt(ctx)
      pose.paint(art)
      ctx.restore()
      if (!returning) hit.addPath(art.shape, placement)
      return hit
    },
  }
}
