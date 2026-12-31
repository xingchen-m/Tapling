export type Ctx = CanvasRenderingContext2D
export type Hit = 'head' | 'body' | 'left' | 'right' | 'tail' | 'fish' | 'mouse' | number

export const stageScale = (width: number, height: number) => Math.min(width / 240, height / 210)

// 固定的墨线只解析一次。会改变的肢体轮廓在每帧按关节位置单独构造。
const shapes = new Map<string, Path2D>()
export function path(d: string) {
  let shape = shapes.get(d)
  if (!shape) {
    shape = new Path2D(d)
    shapes.set(d, shape)
  }
  return shape
}

export function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2)
  ctx.fill()
}

export function fill(ctx: Ctx, d: string | Path2D, color: string) {
  ctx.fillStyle = color
  ctx.fill(typeof d === 'string' ? path(d) : d)
}

export function stroke(ctx: Ctx, d: string | Path2D, ink: string, weight: number) {
  ctx.strokeStyle = ink
  ctx.lineWidth = weight
  ctx.stroke(typeof d === 'string' ? path(d) : d)
}

// 白边只出现在角色剪影外，避免深色模式下肩膀和爪根之间出现白缝。
export function rim(ctx: Ctx, shape: Path2D, weight: number) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-over'
  stroke(ctx, shape, '#fffaf4', weight + 5.5)
  ctx.restore()
}

export function shape(ctx: Ctx, d: string | Path2D, color: string, ink: string, weight: number, dark = false) {
  const p = typeof d === 'string' ? path(d) : d
  if (dark) rim(ctx, p, weight)
  fill(ctx, p, color)
  stroke(ctx, p, ink, weight)
  return p
}

interface Surface { id: Hit; outline: Path2D; matrix: DOMMatrix; clipped: boolean }

// 收集本帧已画出的轮廓。点击时沿遮挡顺序倒查，复用当时的矩阵（包括 DPR、翻滚和抬爪）。
export class PuffHits {
  private parts: Surface[] = []
  private keyboard?: { matrix: DOMMatrix; outline: Path2D; keys: readonly { cap: number }[]; faces: Path2D[] }
  private deskY = Infinity
  private viewport!: DOMMatrix
  private ctx!: Ctx

  begin(ctx: Ctx, deskY: number) {
    this.ctx = ctx
    this.deskY = deskY
    this.viewport = ctx.getTransform()
    this.clear()
  }

  clear() {
    this.keyboard = undefined
    this.parts.length = 0
  }

  mark(id: Hit, outline: Path2D, clipped = false) {
    this.parts.push({ id, outline, matrix: this.ctx.getTransform(), clipped })
  }

  markKeys(outline: Path2D, keys: readonly { cap: number }[], faces: Path2D[]) {
    this.keyboard = { matrix: this.ctx.getTransform(), outline, keys, faces }
  }

  locate(x: number, y: number): Hit | undefined {
    if (!this.parts.length) return
    const { ctx, viewport } = this
    const px = viewport.a * x + viewport.c * y + viewport.e
    const py = viewport.b * x + viewport.d * y + viewport.f
    ctx.save()
    try {
      // 落爪不应吃掉下次连击。仅在键盘范围内细查键帽，其余位置由真实前景接收。
      if (this.keyboard) {
        const { matrix, outline, keys, faces } = this.keyboard
        ctx.setTransform(matrix)
        if (ctx.isPointInPath(outline, px, py)) {
          for (let i = 0; i < keys.length; i++) if (ctx.isPointInPath(faces[i], px, py)) return keys[i].cap
        }
      }
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const part = this.parts[i]
        if (part.clipped && y > this.deskY) continue
        ctx.setTransform(part.matrix)
        if (ctx.isPointInPath(part.outline, px, py)) return part.id
      }
    } finally {
      ctx.restore()
    }
  }
}
