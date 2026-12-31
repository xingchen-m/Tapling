// 源图及参数来自仓库 P0。生成方法见 scripts/standard-atlas.mjs，许可见 public/Bongo-Cat-Mver-LICENSE.txt。
import { frames } from './atlas.json'

export type Rect = typeof frames.body
export type Sprite = keyof typeof frames
export type Ctx = CanvasRenderingContext2D

export function sheet(width: number, height: number, read = false) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d', { willReadFrequently: read })!
}

let probe: Ctx | undefined
export function contains(shape: Path2D, x: number, y: number) {
  return (probe ??= sheet(1, 1)).isPointInPath(shape, x, y)
}

export function drawTile(ctx: Ctx, source: CanvasImageSource, rect: Rect, x = 0, y = 0) {
  const { sx, sy, w, h } = rect
  ctx.drawImage(source, sx, sy, w, h, rect.x + x, rect.y + y, w, h)
}

export interface Atlas {
  image: HTMLImageElement
  pixels: ImageData
}

export let atlas: Atlas | undefined

export async function prepareAtlas(url = 'standard.png') {
  if (atlas) return
  const image = new Image()
  image.src = url
  await image.decode()
  const ctx = sheet(image.naturalWidth, image.naturalHeight, true)
  ctx.drawImage(image, 0, 0)
  atlas = { image, pixels: ctx.getImageData(0, 0, image.naturalWidth, image.naturalHeight) }
}

export function inside(rect: Rect, x: number, y: number) {
  const dx = Math.floor(x) - rect.x
  const dy = Math.floor(y) - rect.y
  if (dx < 0 || dy < 0 || dx >= rect.w || dy >= rect.h || !atlas) return false
  const { data, width } = atlas.pixels
  return data[((rect.sy + dy) * width + rect.sx + dx) * 4 + 3] > 40
}
