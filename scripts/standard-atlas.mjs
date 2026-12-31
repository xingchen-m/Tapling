// 只在更换 P0 美术后运行。用浏览器自己的色彩管理和像素格式，保留所有原始落点。
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
import { chromiumShell } from './headless.mjs'

const root = 'prototypes/p0/mver'
const keys = JSON.parse(readFileSync(root + '/config.json')).standard.keyboard
const sprites = ['mousebg', 'mouse', 'mouse_left', 'mouse_right', 'mouse_side', 'up']
for (let i = 0; i < keys.length; i++) sprites.push('hand/' + i, 'keyboard/' + i)
const images = sprites.map(name => [name, readFileSync(root + '/img/standard/' + name + '.png', 'base64')])

async function assemble(images) {
  function surface(w, h) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c.getContext('2d', { willReadFrequently: true })
  }
  const layers = {}
  for (const [name, data] of images) {
    const image = new Image()
    image.src = 'data:image/png;base64,' + data
    await image.decode()
    const c = surface(image.width, image.height)
    c.drawImage(image, 0, 0)
    layers[name] = c.getImageData(0, 0, image.width, image.height)
  }
  const scene = layers.mousebg
  delete layers.mousebg
  const { width: w, data } = scene
  const h = 352
  for (const name of ['body', 'desk', 'leftEye', 'rightEye', 'mouth']) layers[name] = new ImageData(w, h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (x + w * y) * 4
      if (!data[i + 3]) continue
      if (y >= 150 + x * 108 / w) {
        layers.desk.data.set(data.subarray(i, i + 4), i)
      } else if (x >= 168 && x <= 510) {
        const body = layers.body.data
        body.set(data.subarray(i, i + 4), i)
        if (x >= 230 && x <= 370 && y >= 120 && y <= 181) {
          const key = x < 258 ? 'leftEye' : x > 330 ? 'rightEye' : 'mouth'
          layers[key].data[i + 3] = 255 - data[i]
          body[i] = body[i + 1] = body[i + 2] = 255
        }
      }
    }
  }
  // 切口最后两行含黑色桌沿的抗锯齿。延展干净毛色，否则抬头时会把灰边拉成竖纹。
  const body = layers.body.data
  for (let x = 168; x <= 510; x++) {
    const cut = Math.ceil(150 + x * 108 / w)
    const start = (x + (cut - 3) * w) * 4
    for (let dy = 1; dy <= 32; dy++) body.copyWithin(start + dy * w * 4, start, start + 4)
  }
  // 原图在桌沿下铺了白纸。只从外面漫水去掉空白，键帽内部和鼠标垫保持不透明。
  const desk = layers.desk.data
  const stack = [w * (h - 1)]
  while (stack.length) {
    const p = stack.pop()
    const i = p * 4
    if (desk[i + 3] !== 255 || desk[i] < 246) continue
    desk[i + 3] = 0
    if (p % w) stack.push(p - 1)
    if (p % w !== w - 1) stack.push(p + 1)
    stack.push(p + w, p - w)
  }
  // 把外侧抗锯齿由白底灰边还原成半透明线条，避免深色桌布上的白晕。
  for (let n = 0; n < 3; n++) {
    const old = desk.slice()
    for (let y = 1; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (x + y * w) * 4
        if (desk[i + 3] !== 255 || y < 154 + x * 108 / w) continue
        if (old[i - 1] && old[i + 7] && old[i + 3 - w * 4] && old[i + 3 + w * 4]) continue
        const v = x < 277 && y > 180 ? 150 : 0
        if (desk[i] <= v) continue
        desk[i + 3] = 255 * (255 - desk[i]) / (255 - v)
        desk[i] = desk[i + 1] = desk[i + 2] = v
      }
    }
  }

  // 将键盘整块单独存放，换边时保留从猫咪视角看到的键序和文字。
  layers.board = new ImageData(w, h)
  for (let y = 0; y < h; y++) {
    for (let x = 280; x < w; x++) {
      if (y < 161 + x * 108 / w) continue
      const i = (x + w * y) * 4
      layers.board.data.set(desk.subarray(i, i + 4), i)
      desk[i + 3] = 0
    }
  }

  // 每块只保留非透明像素和一圈采样余量。打包时的 xy 和绘制时的 xy 互相独立。
  const tiles = Object.entries(layers).map(([name, image]) => {
    let x = image.width, y = image.height, r = 0, b = 0
    for (let i = 3; i < image.data.length; i += 4) {
      if (!image.data[i]) continue
      const px = (i >> 2) % image.width, py = Math.floor((i >> 2) / image.width)
      x = Math.min(x, px)
      y = Math.min(y, py)
      r = Math.max(r, px + 1)
      b = Math.max(b, py + 1)
    }
    if (x >= r || y >= b) throw Error('空图层 ' + name)
    return { name, image, x, y, w: r - x, h: b - y }
  }).sort((a, b) => b.h - a.h)
  const width = 1024
  let x = 1, y = 1, row = 0
  const frames = {}
  for (const tile of tiles) {
    if (x + tile.w + 1 > width) { x = 1; y += row + 2; row = 0 }
    frames[tile.name] = { x: tile.x, y: tile.y, w: tile.w, h: tile.h, sx: x, sy: y }
    x += tile.w + 2
    row = Math.max(tile.h, row)
  }
  const ctx = surface(width, y + row + 1)
  for (const { name, image } of tiles) {
    const { x, y, w, h, sx, sy } = frames[name]
    ctx.putImageData(image, sx - x, sy - y, x, y, w, h)
  }
  return { frames, bytes: ctx.canvas.toDataURL().split(',')[1] }
}

const browser = await chromium.launch({ headless: true, executablePath: chromiumShell() })
try {
  const page = await browser.newPage()
  const { frames, bytes } = await page.evaluate(assemble, images)
  const codes = keys.map(([n]) => (n === 32 ? 'Space' : (n < 65 ? 'Digit' : 'Key') + String.fromCharCode(n)))
  const rows = Object.entries(frames).map(([name, frame]) => `    "${name}": ${JSON.stringify(frame)}`)
  writeFileSync('public/standard.png', Buffer.from(bytes, 'base64'))
  writeFileSync('src/characters/cat/standard/atlas.json', `{
  "codes": ${JSON.stringify(codes)},
  "frames": {
${rows.join(',\n')}
  }
}
`)
} finally {
  await browser.close()
}
