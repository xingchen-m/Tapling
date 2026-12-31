import { coatPaint, tintPaw } from '../../src/characters/cat/anatomy/coat'
import { catSkins, markings } from '../../src/characters/cat/skins'
import type { Skin, Sprites } from './render'

const peach = catSkins.peach
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const ink = rgb(peach.edge), eyes = rgb(peach.eyes), pad = rgb(peach.pad)

function sheet({ width, height }: Sprites[string]) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d', { willReadFrequently: true })!
}

// 将桃桃的毛色和花纹映射到原版五官所在的坐标系。整张色图不含轮廓。
function coat(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas
  const area = new Path2D()
  area.rect(0, 0, width, height)
  const face = new DOMMatrix([218, 52, -54, 232, 294, 162])
  ctx.fillStyle = coatPaint(ctx, peach, face)
  ctx.fill(area)
  tintPaw(ctx, area, peach, 0, 218, 0, 310)
  // 抬起的爪子遮住脸颊，掌面只取底色。
  const palm = ctx.getImageData(0, 0, width, height).data
  ctx.save()
  ctx.setTransform(face)
  const patch = new Path2D()
  patch.rect(-2, -2, 4, 4)
  markings(ctx, peach, patch)
  ctx.fillStyle = peach.blushColor
  ctx.beginPath()
  ctx.ellipse(-.385, .038, .078, .051, .21, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(.387, .03, .08, .052, -.17, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  ctx.fillStyle = peach.earFill
  ctx.fill(new Path2D('M276 54 Q286 39 295 33 Q300 36 305 53 Q290 50 276 54 Z M451 113 Q465 103 475 100 Q477 121 471 145 Q466 126 451 113 Z'))
  return { palm, fur: ctx.getImageData(0, 0, width, height).data }
}

// 只在载入时换色。由原始像素的明暗混合线色和毛色，保留所有图层的透明度。
export function peachSkin(source: Sprites): Skin {
  const field = sheet(source.mousebg)
  const { palm, fur } = coat(field)
  const images = { ...source }
  for (const [name, image] of Object.entries(source)) {
    const body = name === 'mousebg'
    const raised = name === 'up'
    if (!body && !raised && !name.startsWith('hand/')) continue
    const ctx = sheet(image)
    ctx.drawImage(image, 0, 0)
    const frame = ctx.getImageData(0, 0, image.width, image.height)
    const pixels = frame.data
    const colors = raised ? palm : fur
    for (let i = 0; i < pixels.length; i += 4) {
      if (!pixels[i + 3]) continue
      const x = i / 4 % image.width, y = Math.floor(i / 4 / image.width)
      // 标准模式底图合并了猫、斜桌沿和键鼠，桌沿及以下保留原色。
      if (body && (x < 168 || x > 510 || y >= 150 + x * 108 / 612)) continue
      const line = body && x >= 230 && x <= 370 && y >= 120 && y <= 181 ? eyes : ink
      const light = pixels[i] / 255
      const pink = raised ? Math.min(1, Math.max(0, (pixels[i] - pixels[i + 1]) / 128)) : 0
      for (let ch = 0; ch < 3; ch++) {
        const color = colors[i + ch] * (1 - pink) + pad[ch] * pink
        pixels[i + ch] = line[ch] + (color - line[ch]) * light
      }
    }
    ctx.putImageData(frame, 0, 0)
    images[name] = ctx.canvas
  }
  return { images, ink, armCoat: field.canvas }
}
