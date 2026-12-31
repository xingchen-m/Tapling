import { decoration } from '../p0/mver/config.json'
import { at, bound, cues, duration, sample } from './playback'
import { scenes, type Frame } from './scene'
import { createView, get, pressed } from './view'

type Mode = 'play' | 'pause' | 'live'
const root = document.body
const track = get<HTMLInputElement>('track')
const help = get<HTMLDialogElement>('instructions')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const toggle = get('toggle')
const live = get('live')
const board = get('boardView')
const held = new Set<string>()
const tapped = new Set<string>()
let face = -1
let mask = 0
let clicked = 0
let x = innerWidth / 2, y = innerHeight / 2
let located = false
let mode: Mode = 'pause'
let previous = 0, time = 0, rate = 1, raf = 0
let paint: (frame: Frame) => void
let displayed: Frame | undefined
let chosen = -1

function hint() {
  get('hint').textContent = mode === 'live'
    ? '移动鼠标、点击或按键，Esc 结束试玩'
    : root.hasAttribute('data-guide') ? '蓝线为 P0 原图的头部和五官'
    : root.hasAttribute('data-actual') ? '虚线框为 260 × 220 像素'
    : board.classList.contains('zoomed') ? '选择上方桌面切换，Esc 返回六格'
    : '点击姿态可定格，点击画面可放大'
}

const view = createView(hint)
const stops = cues.map((cue, i) => {
  const button = document.createElement('button')
  button.textContent = cue.label
  button.onclick = () => select(i)
  get('stops').append(button)
  if (i) {
    const tick = document.createElement('i')
    tick.style.left = (cue.at / duration) * 100 + '%'
    get('markers').append(tick)
  }
  return button
})

// 一次刷新只交给六格一份快照。帧内完成的点按至少显示一帧，之后立即恢复。
function liveFrame() {
  let codes = held
  for (const code of tapped) {
    if (held.has(code)) continue
    if (codes === held) codes = new Set(held)
    codes.add(code)
  }
  const frame = sample(codes, mask | clicked, x / innerWidth, y / innerHeight, face)
  if (codes !== held || (clicked & ~mask)) request()
  tapped.clear()
  clicked = 0
  return frame
}

function update() {
  const manual = mode === 'live'
  const frame = manual ? liveFrame() : at(time)
  if (displayed !== frame) {
    paint(frame)
    displayed = frame
  }
  const next = manual ? -1 : cues.findIndex(c => c.frame === frame)
  if (next !== chosen) {
    chosen = next
    stops.forEach((btn, i) => pressed(btn, i === chosen))
  }
  if (manual) return
  track.value = String(time)
  get('markers').style.setProperty('--done', time / duration * 100 + '%')
  const clock = (time / 1000).toFixed(1).padStart(4, '0')
  if (get('elapsed').textContent !== clock) get('elapsed').textContent = clock
}

function request() {
  if (!raf && !document.hidden && !help.open) raf = requestAnimationFrame(tick)
}

function tick(now: number) {
  raf = 0
  if (previous && now - previous < 1000 / decoration.framerateLimit - 0.5) return request()
  if (mode === 'play' && previous) time = (time + (now - previous) * rate) % duration
  previous = now
  update()
  if (mode === 'play') request()
}

function release() {
  held.clear()
  tapped.clear()
  mask = clicked = 0
  located = false
}

function change(next: Mode) {
  cancelAnimationFrame(raf)
  previous = raf = 0
  release()
  face = -1
  mode = next
  const playing = mode === 'play'
  const manual = mode === 'live'
  root.toggleAttribute('data-running', playing)
  root.toggleAttribute('data-live', manual)
  pressed(live, manual)
  live.querySelector('span')!.textContent = manual ? '结束试玩' : '键鼠试玩'
  toggle.querySelector('use')!.setAttribute('href', playing ? '#pause' : '#start')
  toggle.setAttribute('aria-label', playing ? '暂停' : '播放')
  get('state').textContent = manual ? '实时同步' : playing ? '同步演示' : '已定格'
  hint()
  if (manual) {
    x = innerWidth / 2
    y = innerHeight / 2
    time = 0
    track.value = '0'
    get('markers').style.setProperty('--done', '0%')
    get('elapsed').textContent = '00.0'
  }
  if (!manual) update()
  if (playing || manual) request()
}

function select(i: number) {
  time = cues[(i + cues.length) % cues.length].at
  change('pause')
}

function step(delta: number) {
  select(cues.findLastIndex(c => c.at <= time) + delta)
}

function key(e: KeyboardEvent) {
  if (help.open) return
  const down = e.type === 'keydown'
  if (down && e.code === 'Escape') {
    if (mode === 'live') select(0)
    else view.close()
    return
  }
  if (down && (e.metaKey || e.ctrlKey || e.altKey || e.isComposing)) return
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    e.preventDefault()
    if (down) step(e.code === 'ArrowLeft' ? -1 : 1)
    return
  }
  if (!bound(e.code)) return
  e.preventDefault()
  if (e.repeat || (!down && mode !== 'live')) return
  if (mode !== 'live') change('live')
  if (down && e.code.startsWith('Numpad')) {
    const id = Number(e.code.slice(-1)) - 1
    face = face === id ? -1 : id
  } else if (down && e.code === 'Quote') face = -1
  else if (down) {
    held.add(e.code)
    tapped.add(e.code)
  } else held.delete(e.code)
  request()
}

function mouse(e: MouseEvent) {
  if (mode !== 'live' || help.open) return
  const onControl = e.target instanceof Element && !!e.target.closest('button,input,dialog')
  if (e.type === 'mousedown' && onControl) return
  if (!located || !decoration.mouse_force_move) {
    x = e.clientX
    y = e.clientY
  } else if (e.type === 'mousemove') {
    x += e.movementX
    y += e.movementY
  }
  x = Math.min(innerWidth, Math.max(0, x))
  y = Math.min(innerHeight, Math.max(0, y))
  located = true
  mask = onControl && !mask ? 0 : e.buttons
  if (e.type === 'mousedown') clicked |= mask
  request()
}

function playPause() {
  change(mode === 'play' ? 'pause' : 'play')
}

function setup() {
  toggle.onclick = playPause
  get('prev').onclick = () => step(-1)
  get('next').onclick = () => step(1)
  get('speed').onclick = () => {
    rate = rate === 1 ? 0.5 : rate === 0.5 ? 0.25 : 1
    get('speed').textContent = rate + '×'
  }
  live.onclick = () => mode === 'live' ? select(0) : change('live')
  track.max = String(duration)
  get('length').textContent = (duration / 1000).toFixed(1)
  track.oninput = () => {
    time = track.valueAsNumber
    change('pause')
  }
  get('helpButton').onclick = () => {
    if (mode === 'live') select(0)
    help.showModal()
    previous = 0
    cancelAnimationFrame(raf)
    raf = 0
  }
  get('dismiss').onclick = () => help.close()
  help.onclick = e => { if (e.target === help) help.close() }
  help.onclose = () => { if (mode === 'play') request() }
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', key)
  window.addEventListener('mousemove', mouse)
  window.addEventListener('mousedown', mouse)
  window.addEventListener('mouseup', mouse)
  window.addEventListener('contextmenu', e => { if (mode === 'live') e.preventDefault() })
  window.addEventListener('resize', () => {
    located = false
    if (mode === 'live') request()
  })
  document.addEventListener('mouseleave', () => { located = false })
  window.addEventListener('blur', () => {
    if (mode === 'live') {
      release()
      request()
    }
  })
  document.addEventListener('visibilitychange', () => {
    previous = 0
    if (document.hidden) {
      cancelAnimationFrame(raf)
      raf = 0
      release()
    } else if (mode !== 'pause') request()
  })
  motion.onchange = () => { if (mode === 'play' && motion.matches) change('pause') }
  change(motion.matches ? 'pause' : 'play')
  root.dataset.ready = 'true'
  get('loading').remove()
}

scenes(view.cells).then(draw => {
  paint = draw
  setup()
}).catch(error => {
  get('loading').textContent = '预览加载失败，请重新打开页面。'
  console.error(error)
})
