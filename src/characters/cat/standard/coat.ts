import { coatPaint, tintPaw } from '../anatomy/coat'
import { applyMatrix, type BendPose } from '../anatomy/bend'
import { catSkins, markings, type CatSkin } from '../skins'
import { frames } from './atlas.json'
import { sheet, type Atlas, type Ctx, type Rect } from './atlas'

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const palettes = new Map<CatSkin, ReturnType<typeof createPaint>>()

// P0 的脸部坐标系。脸颊到肩根在同一张毛色图上取样，不随鼠标行程缩放。
const faceAxes = [218, 52, -54, 232, 294, 162]

function baseCoat(ctx: Ctx, skin: CatSkin, axes = new DOMMatrix(faceAxes)) {
  const area = new Path2D()
  // 小爪贴片已经平移到身体坐标，不能按贴片高度截掉掌根的底色。
  const height = Math.max(352, ctx.canvas.height)
  area.rect(0, 352 - height, 612, height)
  ctx.fillStyle = coatPaint(ctx, skin, axes)
  ctx.fill(area)
  if (!skin.gloves) tintPaw(ctx, area, skin, 0, 218, 0, 310)
}

function colorField(skin: CatSkin) {
  const ctx = sheet(612, 352, true)
  if (skin === catSkins.classic) {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, 612, 352)
    return { ctx }
  }
  baseCoat(ctx, skin)
  // 抬起的肉垫会滑过脸颊，只取没有脸部花纹的底色。
  const palm = ctx.getImageData(frames.up.x, frames.up.y, frames.up.w, frames.up.h)
  details(ctx, skin, new DOMMatrix(faceAxes))
  return { ctx, palm }
}

function details(ctx: Ctx, skin: CatSkin, axes: DOMMatrix, bend?: BendPose) {
  ctx.save()
  applyMatrix(ctx, axes)
  const patch = new Path2D()
  patch.rect(-2, -2, 4, 4)
  markings(ctx, skin, patch)
  if (skin.blush) {
    ctx.fillStyle = skin.blushColor ?? '#fbd8e0'
    ctx.beginPath()
    ctx.ellipse(-0.385, 0.038, 0.078, 0.051, 0.21, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(0.387, 0.03, 0.08, 0.052, -0.17, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
  if (skin.ears) {
    ctx.fillStyle = skin.earFill ?? skin.pad
    ctx.save()
    if (bend) applyMatrix(ctx, bend.upper)
    ctx.fill(new Path2D('M276 54 Q286 39 295 33 Q300 36 305 53 Q290 50 276 54 Z'))
    ctx.restore()
    ctx.save()
    if (bend) applyMatrix(ctx, bend.lower)
    ctx.fill(new Path2D('M451 113 Q465 103 475 100 Q477 121 471 145 Q466 126 451 113 Z'))
    ctx.restore()
  }
}

// 仅弯腰时借用一张向上延展的毛色图。左右爪和身体在本帧内共用，命中不持有画布。
let extended: Ctx | undefined
export function bentColors(art: StandardPaint, skin: CatSkin, bend: BendPose): StandardPaint {
  const ctx = extended ??= sheet(612, 480)
  ctx.setTransform(1, 0, 0, 1, 0, ctx.canvas.height - 352)
  const axes = bend.face.multiply(new DOMMatrix(faceAxes))
  baseCoat(ctx, skin, axes)
  details(ctx, skin, axes, bend)
  return { ...art, coat: ctx.canvas }
}

export function drawCoat(ctx: Ctx, coat: HTMLCanvasElement) {
  ctx.drawImage(coat, 0, 352 - coat.height)
}

// 只有掌端异色。渐变以掌心为中心，随按键、鼠标或道具移动，肩根保留原花纹。
export function tintTip(ctx: Ctx, tip: string | undefined, x: number, y: number) {
  if (!tip) return
  // 最短按键姿态的掌心距肩边只有 55px，保留上方 15px 的连续毛色。
  const radius = 40
  const tint = ctx.createRadialGradient(x, y, 18, x, y, radius)
  tint.addColorStop(0, tip)
  tint.addColorStop(1, tip + '00')
  ctx.fillStyle = tint
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

// 每一帧落爪有不同的角度。从原图底部的实色轮廓找掌心，不依赖键盘布局或桌面。
function palmCenter(rect: Rect, pixels: ImageData) {
  let sum = 0, count = 0
  for (let row = rect.h - 20; row < rect.h; row++) {
    const start = ((rect.sy + row) * pixels.width + rect.sx) * 4
    for (let col = 0; col < rect.w; col++) {
      if (pixels.data[start + col * 4 + 3] < 192) continue
      sum += col
      count++
    }
  }
  return { x: count ? sum / count : rect.w / 2, y: rect.h - 18 }
}

// 将 P0 按键手拆成原图透明度与轮廓。抬手后肩根按身体坐标取色，掌尖仍跟着手，
// 避免三花斑块、虎斑条纹随贴片旋转。只为实际使用的手帧缓存局部画布。
function heldTile(rect: Rect, source: Atlas, skin: CatSkin, ink: number[], tip?: string) {
  const { x, y, w, h, sx, sy } = rect
  const layer = sheet(w, h)
  // 掌心擦过额头时不能染上腮红与耳尖。将手背底色、掌尖、描边烘焙为一层，
  // 肩根最初 8px 只留轮廓，之后逐渐盖住身体花纹。
  const overlay = sheet(w, h, true)
  overlay.translate(-x, -y)
  baseCoat(overlay, skin)
  overlay.resetTransform()
  const center = palmCenter(rect, source.pixels)
  tintTip(overlay, tip, center.x, center.y)
  const image = overlay.getImageData(0, 0, w, h)
  const { data, width } = source.pixels
  for (let row = 0; row < h; row++) {
    const fade = Math.min(1, Math.max(0, (row - 8) / 28))
    for (let col = 0; col < w; col++) {
      const from = ((sy + row) * width + sx + col) * 4
      const i = (row * w + col) * 4
      const line = 1 - data[from] / 255
      const alpha = line + fade * (1 - line)
      image.data[i + 3] = 255 * alpha
      if (!alpha) continue
      for (let ch = 0; ch < 3; ch++) {
        image.data[i + ch] += (ink[ch] - image.data[i + ch]) * line / alpha
      }
    }
  }
  overlay.putImageData(image, 0, 0)
  return (ctx: Ctx, coat: HTMLCanvasElement, body: DOMMatrix) => {
    layer.clearRect(0, 0, w, h)
    layer.save()
    layer.setTransform(body.a, body.b, body.c, body.d, body.e - x, body.f - y)
    drawCoat(layer, coat)
    layer.restore()
    layer.drawImage(overlay.canvas, 0, 0)
    layer.save()
    layer.globalCompositeOperation = 'destination-in'
    layer.drawImage(source.image, sx, sy, w, h, 0, 0, w, h)
    layer.restore()
    ctx.drawImage(layer.canvas, x, y)
  }
}

function createPaint(skin: CatSkin, source: Atlas) {
  const field = colorField(skin)
  const classic = skin === catSkins.classic
  const edge = classic ? '#000000' : skin.edge
  const eyes = classic ? '#000000' : skin.eyes
  const tip = skin.gloves ? skin.paw : undefined
  const ink = rgb(edge), pupil = rgb(eyes), pad = rgb(skin.pad), paw = rgb(skin.paw)
  const tiles = new Map<Rect, HTMLCanvasElement>()
  const held = new Map<Rect, ReturnType<typeof heldTile>>()
  const { pixels } = source

  // 从毛色图按需截取区域，原位混合描边和肉垫。不为每款皮肤保留整幅 ImageData 副本。
  function dye(rect: Rect) {
    const { sx, sy, w, h, x, y } = rect
    const face = rect === frames.leftEye || rect === frames.rightEye || rect === frames.mouth
    const raised = rect === frames.up
    const glove = !!tip && !face && !raised && rect !== frames.body
    const ctx = sheet(w, h, glove)
    let image: ImageData
    if (glove) {
      const center = palmCenter(rect, pixels)
      ctx.drawImage(field.ctx.canvas, -x, -y)
      tintTip(ctx, tip, center.x, center.y)
      image = ctx.getImageData(0, 0, w, h)
    } else if (raised && field.palm) image = field.palm
    else if (face) image = ctx.createImageData(w, h)
    else image = field.ctx.getImageData(x, y, w, h)
    const dst = image.data, src = pixels.data
    for (let row = 0; row < h; row++) {
      for (let col = 0; col < w; col++) {
        const from = ((sy + row) * pixels.width + sx + col) * 4
        const i = (row * w + col) * 4
        dst[i + 3] = src[from + 3]
        if (!dst[i + 3]) continue
        const light = src[from] / 255
        const pink = raised ? Math.min(1, Math.max(0, (src[from] - src[from + 1]) / 128)) : 0
        for (let ch = 0; ch < 3; ch++) {
          const color = raised && tip ? paw[ch] : dst[i + ch]
          const fur = color + (pad[ch] - color) * pink
          dst[i + ch] = face ? pupil[ch] : ink[ch] + (fur - ink[ch]) * light
        }
      }
    }
    ctx.putImageData(image, 0, 0)
    tiles.set(rect, ctx.canvas)
    return ctx.canvas
  }
  return {
    coat: field.ctx.canvas, edge, eyes, tip, glow: skin.eyeGlow,
    eyeRim: skin.eyeRim,
    paintHeld(ctx: Ctx, rect: Rect, body: DOMMatrix, acrossFace = false) {
      // 保留桃桃捧杯的原始贴片。擦汗时肩根扫过腮红，需在新位置取色。
      if (classic || (skin === catSkins.peach && !acrossFace)) return this.paint(ctx, rect)
      let draw = held.get(rect)
      if (!draw) {
        draw = heldTile(rect, source, skin, ink, tip)
        held.set(rect, draw)
      }
      draw(ctx, this.coat, body)
    },
    paint(ctx: Ctx, rect: Rect, x = rect.x, y = rect.y) {
      if (classic) ctx.drawImage(source.image, rect.sx, rect.sy, rect.w, rect.h, x, y, rect.w, rect.h)
      else ctx.drawImage(tiles.get(rect) ?? dye(rect), x, y)
    },
  }
}

export type StandardPaint = ReturnType<typeof createPaint>

export function colorsFor(skin: CatSkin, source: Atlas) {
  let cached = palettes.get(skin)
  if (!cached) {
    // 连续浏览全部皮肤时避免给每套搭配常驻一份像素缓存。
    if (palettes.size >= 3) palettes.delete(palettes.keys().next().value!)
    cached = createPaint(skin, source)
  }
  palettes.delete(skin)
  palettes.set(skin, cached)
  return cached
}
