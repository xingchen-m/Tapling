import { caps } from '../../src/engine/input/keys'
import type { MouseButton } from '../../src/shared/types'
import { catSkins } from '../../src/characters/cat/skins'
import { Comparison, type Skin } from './motion'
import { duration, fps, key, length, scenes } from './playback'

const byId = (id: string) => document.getElementById(id)!
const input = (id: string) => byId(id) as HTMLInputElement
const contexts = Array.from(document.querySelectorAll('canvas'), canvas => {
  const c = canvas.getContext('2d')!
  c.scale(3,3)
  return c
})
const skin = byId('skin') as HTMLSelectElement
for (const [id, entry] of Object.entries(catSkins)) skin.add(new Option(entry.name, id))
skin.value = 'peach'
const slider = input('timeline')
slider.max = String(duration-1)
const pad = byId('pad')
const mouse = byId('mouse')
const buttons: MouseButton[] = ['left', 'middle', 'right']
const buttonLabels = { left: '左键', right: '右键', middle: '中键' }

let live = false
let loop = false
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
let view = new Comparison()
let previous = performance.now()
let fraction = 0
let request = 0
const down = new Set<string>()
const activePointers = new Map<number, string>()
const choices = scenes.map((title, i) => {
  const button = document.createElement('button')
  button.textContent = title
  button.onclick = () => { playing = true; seek(i * length) }
  byId('scenes').append(button)
  return button
})

function render() {
  view.paint(contexts, skin.value as Skin, input('fx').checked)
  if (!live) {
    slider.value = String(view.tick)
    byId('stamp').textContent = (view.tick / fps).toFixed(2) + ' / ' + duration/fps + 's'
    choices.forEach((v,i) => v.setAttribute('aria-pressed', String(Math.floor(view.tick / length) === i)))
  }
  const f = view.snap.computer!
  const labels: string[] = []
  for (const el of document.querySelectorAll('#keyboard .on')) el.classList.remove('on')
  for (const k of f.lit) {
    if (k.pressure < .3) continue
    keycaps[k.index].classList.add('on')
    labels.push(caps[k.index].label)
  }
  mouse.style.left = (50 + f.x*39) + '%'
  mouse.style.top = (50 + f.y*35) + '%'
  for (const [i, el] of Array.from(mouse.children).entries()) {
    const bit = [1,4,2][i]
    el.classList.toggle('on', !!(f.pressed & bit))
    if (f.pressed & bit) labels.push(buttonLabels[buttons[Math.log2(bit)]])
  }
  byId('keys').textContent = labels.join(' + ') || (view.wave && view.tick < view.stopped ? '挥爪' :
    view.snap.mouse.active ? '鼠标移动' : '待机')
}
function frame(now: number) {
  request = 0
  fraction += Math.min(100, Math.max(0, now - previous)) * fps / 1000 * (live ? 1 : Number(input('speed').value))
  previous = now
  if (fraction >= 1) {
    while (fraction >= 1) {
      if (!live && loop && (view.tick + 1) % length === 0) {
        const start = view.tick + 1 - length
        view = new Comparison()
        view.seek(start)
      } else if (!live && view.tick + 1 === duration) view = new Comparison()
      else view.advance(!live)
      fraction--
    }
    render()
  }
  schedule()
}
function schedule() {
  if (!request && (live || playing) && !document.hidden) request = requestAnimationFrame(frame)
}
function refresh() {
  cancelAnimationFrame(request)
  request = 0
  previous = performance.now()
  fraction = 0
  const play = byId('play')
  play.setAttribute('aria-label', playing ? '暂停' : '播放')
  play.innerHTML = playing ? '<svg viewBox="0 0 16 16"><path d="M5 3v10m6-10v10" style="stroke-width:3"/></svg>' :
    '<svg viewBox="0 0 16 16"><path d="M4 2l9 6-9 6Z" fill="currentColor"/></svg>'
  render()
  schedule()
}
function seek(t: number) {
  if (t < view.tick) view = new Comparison()
  view.seek(t)
  refresh()
}
function manual(on: boolean) {
  if (on === live) return
  live = on
  playing = !on
  view = new Comparison()
  down.clear()
  activePointers.clear()
  document.body.classList.toggle('live', live)
  byId('auto').setAttribute('aria-pressed', String(!live))
  byId('live').setAttribute('aria-pressed', String(live))
  byId('status').textContent = live ? '现场输入' : '同步输入'
  hint()
  refresh()
}
function hint() {
  byId('hint').textContent = live ?
    '试着在挥爪时按 A，或按住鼠标再敲 W 和 D。仅本页响应，不保存输入。Esc 退出。' :
    '点击片段跳转，拖动进度条逐帧对照。点击下方键盘或鼠标区可直接试玩。'
}
byId('live').onclick = () => manual(true)
byId('auto').onclick = () => manual(false)
byId('hello').onclick = () => view.send({ type:'wave' })
byId('play').onclick = () => { playing = !playing; refresh() }
byId('loop').onclick = () => {
  loop = !loop
  byId('loop').setAttribute('aria-pressed', String(loop))
}
for (const [id, amount] of [['back', -1], ['next', 1]] as const) {
  byId(id).onclick = () => { playing = false; seek((view.tick + amount + duration) % duration) }
}
slider.oninput = () => { playing = false; seek(slider.valueAsNumber) }
skin.onchange = render
input('fx').onchange = render
input('actual').onchange = () => document.body.classList.toggle('actual', input('actual').checked)

function type(code: string, pressed: boolean) {
  const event = key(code, pressed)
  if (!event || down.has(code) === pressed) return
  if (pressed) down.add(code)
  else down.delete(code)
  view.send(event)
}

const keycaps = caps.map(cap => {
  const b = document.createElement('button')
  b.style.gridColumn = 'span ' + Math.round(cap.width*2)
  b.textContent = cap.label
  b.ariaLabel = cap.code
  b.onpointerdown = e => {
    if (e.button !== 0) return
    manual(true)
    b.setPointerCapture(e.pointerId)
    activePointers.set(e.pointerId, cap.code)
    type(cap.code, true)
  }
  b.onlostpointercapture = e => {
    if (activePointers.delete(e.pointerId)) type(cap.code, false)
  }
  b.onclick = e => {
    if (e.detail) return
    manual(true)
    type(cap.code, true)
    type(cap.code, false)
  }
  byId('keyboard').append(b)
  return b
})
window.addEventListener('keydown', e => {
  if (!live || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.key === 'Tab') return
  if (e.key === 'Escape') { manual(false); return }
  if (e.target instanceof HTMLSelectElement || !key(e.code, true)) return
  e.preventDefault()
  if (!e.repeat) type(e.code, true)
})
window.addEventListener('keyup', e => { if (live) type(e.code, false) })

function move(e: PointerEvent) {
  if (!live) return
  const r = pad.getBoundingClientRect()
  view.send({ type:'mouseMove', nx: 2*(e.clientX-r.left)/r.width - 1, ny: 2*(e.clientY-r.top)/r.height - 1 })
}
pad.onpointermove = move
pad.onpointerdown = e => {
  if (!buttons[e.button]) return
  e.preventDefault()
  pad.setPointerCapture(e.pointerId)
  manual(true)
  move(e)
  view.send({ type:'mouseDown', button:buttons[e.button] })
}
pad.onlostpointercapture = () => {
  if (live) for (const button of buttons) view.send({ type:'mouseUp', button })
}
pad.oncontextmenu = e => e.preventDefault()
pad.onwheel = e => {
  if (!live) return
  e.preventDefault()
  view.send({ type:'wheel', dy:-e.deltaY })
}
window.addEventListener('blur', () => {
  if (!live) return
  activePointers.clear()
  down.clear()
  view = new Comparison()
  refresh()
})
document.addEventListener('visibilitychange', refresh)
hint()
refresh()
