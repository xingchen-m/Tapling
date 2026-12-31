import { rightHand, edgeStrip, type Point } from '../p0/arm'
import { decoration } from '../p0/mver/config.json'
import { peachSkin } from '../p0/peach'
import type { Skin, Sprites } from '../p0/render'

export const [width, height] = decoration.window_size
export const slope = 108 / 612
export const rim = (x: number) => 154 + slope * x
export type Context = CanvasRenderingContext2D

export function sheet() {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return c.getContext('2d')!
}

export async function loadPair() {
  const images: Sprites = {}
  const bytes: Record<string, string> = JSON.parse(document.getElementById('sprites')!.textContent!)
  await Promise.all(Object.entries(bytes).map(async ([id, data]) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + data
    await image.decode()
    images[id] = image
  }))
  const white: Skin = { images, ink: decoration.armLineColor }
  return [white, peachSkin(images)] as const
}

// P0 的底图中只有桌沿以下需要更换。原生像素直接复制，避免斜裁切把桌沿抗锯齿两次。
export function catLayer(skin: Skin) {
  const ctx = sheet()
  ctx.drawImage(skin.images.mousebg, 0, 0)
  const frame = ctx.getImageData(0, 0, width, height)
  const pixels = new Uint32Array(frame.data.buffer)
  for (let y = 0; y < height; y++) {
    const last = Math.max(0, Math.min(width, Math.ceil((y - 160) / slope)))
    pixels.fill(0, y * width, y * width + last)
  }
  ctx.putImageData(frame, 0, 0)
  return ctx.canvas
}

// 左爪抬起时，掌根遮住了 P0 鼠标手原本连到左颊的开口。
// 只填掌根后面的缺口，不重画任何可见的耳尖、脸颊、眼睛和嘴。
const cheek = new Path2D('M174 106 L192 119 L195 186 L140 176 L151 124 Z')

function fur(ctx: Context, skin: Skin, path: Path2D) {
  ctx.save()
  ctx.clip(path)
  if (skin.armCoat) ctx.drawImage(skin.armCoat, 0, 0)
  else {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, width, height)
  }
  ctx.restore()
}

export function leftPalm(skin: Skin) {
  const ctx = sheet()
  // 掌心沿原图的桌沿倾角平移。底端与脸颊衔接处渐隐，保留原掌缘和肉垫。
  ctx.drawImage(skin.images.up, -246, -43)
  const fade = ctx.createLinearGradient(190, 141, 197, 160)
  fade.addColorStop(0, '#0000')
  fade.addColorStop(1, '#000')
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = fade
  ctx.fill(new Path2D('M190 135 L207 149 L224 150 L222 187 L152 187 L152 174 Q187 172 190 135'))
  return (target: Context) => {
    fur(target, skin, cheek)
    target.drawImage(ctx.canvas, 0, 0)
  }
}

function loop(points: Point[]) {
  const p = new Path2D()
  for (const point of points) p.lineTo(...point)
  p.closePath()
  return p
}

// 直接从已确认的 P0 手臂行程里选取落掌姿态。两侧肩根的位置、切线和线宽均沿用原型。
export function strikePose(x: number, y: number) {
  const { points } = rightHand(x, y)
  const fill = loop(points)
  const edges = [7, 6].map(weight => {
    const strip = edgeStrip(points, weight)
    const outline = loop([...strip.filter((_, i) => i % 2 === 0), ...strip.filter((_, i) => i % 2 === 1).reverse()])
    const ends = [0, points.length - 1].map(i => {
      const cap = new Path2D()
      cap.arc(...points[i], (weight - i * 0.08) / 2, 0, 2 * Math.PI)
      return cap
    })
    return { outline, ends }
  })
  return (ctx: Context, skin: Skin) => {
    fur(ctx, skin, fill)
    ctx.save()
    ctx.fillStyle = 'rgb(' + skin.ink.join(',') + ')'
    edges.forEach(({ outline, ends }, i) => {
      ctx.globalAlpha = i ? 1 : 77 / 255
      ctx.fill(ends[0])
      ctx.fill(outline)
      ctx.fill(ends[1])
    })
    ctx.restore()
  }
}
