// Bongo Cat Mver · mode 1. Source and MIT notice in mver/ and README.md.
import { decoration, standard } from './mver/config.json'
import { peachSkin } from './peach'
import { renderer, type Skin, type Sprites } from './render'

const original = document.querySelector<HTMLCanvasElement>('#original')!
const peach = document.querySelector<HTMLCanvasElement>('#peach')!
const canvases = [original, peach]
for (const canvas of canvases) {
  canvas.width = decoration.window_size[0]
  canvas.height = decoration.window_size[1]
}

async function load() {
  const images: Sprites = {}
  const data: Record<string, string> = JSON.parse(document.getElementById('sprites')!.textContent!)
  await Promise.all(Object.entries(data).map(async ([key, bytes]) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + bytes
    await image.decode()
    images[key] = image
  }))
  const base: Skin = { images, ink: decoration.armLineColor }
  const skin = peachSkin(images)
  const create = () => renderer(original, base, peach, skin)
  const lost = new Set<HTMLCanvasElement>()
  for (const canvas of canvases) {
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault()
      lost.add(canvas)
      draw = undefined
    })
    canvas.addEventListener('webglcontextrestored', () => {
      lost.delete(canvas)
      if (lost.size) return
      draw = create()
      schedule()
    })
  }
  draw = create()
  frame(0)
  for (const canvas of canvases) canvas.dataset.ready = 'true'
}

const codes = new Map<string, number>([['Space', 32], ['Quote', 222]])
for (const k of '1234567') codes.set('Digit' + k, k.charCodeAt(0))
for (const k of 'QERADSW') codes.set('Key' + k, k.charCodeAt(0))
for (const k of '1234') codes.set('Numpad' + k, 96 + Number(k))

const held = new Set<number>()
const active = (keys: number[]) => keys.every(key => held.has(key))
const order = new Set<number>()
let faces = new Set<number>()
let face = -1
let draw: ReturnType<typeof renderer> | undefined
let request = 0
let previous = -Infinity
const interval = 1000 / decoration.framerateLimit
let x = innerWidth / 2, y = innerHeight / 2

function frame(now: number) {
  request = 0
  if (!draw) return
  if (now - previous < interval - .5) return schedule()
  previous = now

  // 与 drawhand 一样，只在组合键从未按到按下时改变先后次序。
  standard.hand.forEach((keys, i) => {
    if (active(keys)) order.add(i)
    else order.delete(i)
  })
  const keyboard: number[] = []
  standard.keyboard.forEach((keys, i) => { if (active(keys)) keyboard.push(i) })
  const buttons: string[] = []
  for (const name of ['mouse_left', 'mouse_right', 'mouse_side'] as const) {
    if (standard[name].some(key => held.has(key))) buttons.push(name)
  }

  if (active(decoration.emoticonClear)) face = -1
  const next = new Set<number>()
  let triggered = -1
  standard.face.forEach((keys, i) => {
    if (!active(keys)) return
    next.add(i)
    if (!faces.has(i)) triggered = i
  })
  if (triggered !== -1) face = face === triggered ? -1 : triggered
  faces = next
  draw(clamp(x / innerWidth), clamp(y / innerHeight), buttons, keyboard, [...order].at(-1) ?? -1, face)
}

function clamp(n: number) {
  return Math.max(0, Math.min(1, n))
}

function schedule() {
  if (!request) request = requestAnimationFrame(frame)
}

function key(e: KeyboardEvent) {
  const vk = codes.get(e.code)
  if (vk === undefined) return
  if (!e.metaKey && !e.ctrlKey && !e.altKey) e.preventDefault()
  if (e.repeat) return
  if (e.type === 'keydown') held.add(vk)
  else held.delete(vk)
  schedule()
}

// 以本页可视区代替 Windows 工作区。第一次收到指针时定位，之后使用相对位移。
let located = false
function mouse(e: MouseEvent) {
  if (decoration.mouse_force_move && located) {
    if (e.type === 'mousemove') {
      x = Math.max(0, Math.min(innerWidth, x + e.movementX))
      y = Math.max(0, Math.min(innerHeight, y + e.movementY))
    }
  } else {
    x = e.clientX
    y = e.clientY
  }
  located = true
  for (const [mask, vk] of [[1, 1], [2, 2], [8, 5], [16, 6]]) {
    if (e.buttons & mask) held.add(vk)
    else held.delete(vk)
  }
  schedule()
}

window.addEventListener('keydown', key)
window.addEventListener('keyup', key)
document.addEventListener('mouseleave', () => { located = false })
window.addEventListener('mousemove', mouse)
window.addEventListener('mousedown', mouse)
window.addEventListener('mouseup', mouse)
window.addEventListener('contextmenu', e => e.preventDefault())
window.addEventListener('blur', () => {
  held.clear()
  faces.clear()
  order.clear()
  located = false
  schedule()
})
window.addEventListener('resize', () => { located = false; schedule() })
void load()
