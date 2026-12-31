import type { PawPose } from '../../actions/pastimes/art'
import type { Moment } from '../../actions/moments'
import { contains, inside } from '../../standard/atlas'
import { frames } from '../../standard/atlas.json'
import type { StandardPaint } from '../../standard/coat'
import { armAt, paintArm } from '../../standard/mouse'
import type { Hand } from './index'

// 已确认的两只爪。沿各自宽度收窄 8%，长度保持原样。只在首次绘制时读取 DOMMatrix。
let leftShape: DOMMatrix | undefined
let rightShape: DOMMatrix | undefined
function basis(left: boolean) {
  if (left) return leftShape ??= new DOMMatrix()
    .translateSelf(-248, -199).translateSelf(183, 146).rotateSelf(-87)
    .rotateSelf(33).scaleSelf(0.92, 1).rotateSelf(-33).translateSelf(-196, -144)
  return rightShape ??= new DOMMatrix()
    .translateSelf(-329, -214).translateSelf(443, 179).rotateSelf(64)
    .scaleSelf(0.92, 1).translateSelf(-436, -215)
}

export function pawTransform(left: boolean, pose: PawPose) {
  return new DOMMatrix().translateSelf(pose.x, pose.y)
    .rotateSelf(pose.turn * 180 / Math.PI).multiplySelf(basis(left))
}

// 擦汗和哈欠都沿用同一只爪。手背横过前额，哈欠停在嘴边，肩根保持开口。
export function facePose(m: Moment): PawPose {
  const wipe = m.kind === 'wipe'
  return {
    x: 356 + ((wipe ? 252 : 243) + 206 * m.x - 356) * m.reach - 74 * m.reach * (1 - m.reach),
    y: 235 + ((wipe ? 130 : 174) + 220 * m.y - 235) * m.reach,
    turn: -0.86 + (wipe ? 2.12 : 1.46) * m.reach,
  }
}

export function posed(art: StandardPaint, left: boolean, pose: PawPose, body?: DOMMatrix): Hand {
  const matrix = pawTransform(left, pose)
  const inverse = matrix.inverse()
  const arm = left ? armAt(0.4, 0.52) : undefined
  const tile = frames['hand/1']
  return {
    behind: !body,
    shoulder: true,
    draw(ctx) {
      ctx.save()
      ctx.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f)
      // 轮廓随手动，花纹在身体坐标取样。两只爪独立绘制，不牵动脸的外缘。
      const coat = body ? inverse.multiply(body) : inverse
      if (arm) paintArm(ctx, arm, art, coat)
      else art.paintHeld(ctx, tile, coat, !body)
      ctx.restore()
    },
    hit(x, y) {
      const p = inverse.transformPoint({ x, y })
      return arm ? contains(arm.fill, p.x, p.y) : inside(tile, p.x, p.y)
    },
  }
}
