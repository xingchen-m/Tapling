import type { MascotDesk } from '../../../shared/model'
import { paintSurface } from '../outfits/surfaces'
import type { PlayPose } from './paws'
// 桌沿、掌心落点和裁切共用同一坐标系。
export const CAT_DESK_TILT = 0.17
export const CAT_DESK_Y = 0.365

let matrix: DOMMatrix | undefined
export function catDeskMatrix() {
  return (matrix ??= new DOMMatrix()
    .translateSelf(0, CAT_DESK_Y)
    .rotateSelf((CAT_DESK_TILT * 180) / Math.PI)
    .translateSelf(0, -CAT_DESK_Y))
}

let inverse: DOMMatrix | undefined
export function inverseCatDeskMatrix() {
  return (inverse ??= catDeskMatrix().inverse())
}

export function catDeskPoint(x: number, y: number) {
  const cos = Math.cos(CAT_DESK_TILT)
  const sin = Math.sin(CAT_DESK_TILT)
  const dy = y - CAT_DESK_Y
  return { x: x * cos - dy * sin, y: CAT_DESK_Y + x * sin + dy * cos }
}

export const deskTargets = {
  left: { x: -0.46, y: CAT_DESK_Y + 0.16 },
  right: { x: 0.32, y: CAT_DESK_Y + 0.16 },
}

// 只复用同一轮廓的变换结果，动态鼓面随原路径一起释放。
const surfaceShapes = new WeakMap<Path2D, Path2D>()
let surfaceTransform: DOMMatrix | undefined

export function drawPlaySurface(
  ctx: CanvasRenderingContext2D,
  play: PlayPose,
  dark: boolean,
  kind: MascotDesk,
) {
  const matrix = catDeskMatrix()
  const top = CAT_DESK_Y
  ctx.save()
  ctx.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f)
  ctx.translate(0, top)
  const local = paintSurface(ctx, kind, play, dark)
  ctx.restore()
  const cached = surfaceShapes.get(local)
  if (cached) return cached
  const shape = new Path2D()
  shape.addPath(local, (surfaceTransform ??= matrix.translate(0, top)))
  surfaceShapes.set(local, shape)
  return shape
}

export function playPaw(play: PlayPose, side: number) {
  const { motion, x, y } = play
  const { press, rebound } = side < 0 ? play.left : play.right
  const paw = { press, roll: 0 }
  const point = side < 0 ? deskTargets.left : deskTargets.right
  const target = catDeskPoint(point.x, point.y)
  return {
    ...paw,
    x: target.x + 0.035 * x,
    y: target.y - 0.118 + 0.112 * press - 0.1 * rebound * motion + 0.015 * y,
  }
}
