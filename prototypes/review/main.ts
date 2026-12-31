import { cat } from '../../src/characters/cat/definition'
import { catLabels } from '../../src/characters/cat/outfits/labels'
import { isComputer, isFullDesk } from '../../src/characters/cat/desktop/computer'
import { prepareAtlas } from '../../src/characters/cat/standard/atlas'
import type { MascotDesk } from '../../src/shared/model'
import { catalog, desks, sections, type Card, type Section } from './catalog'
import { Playback } from './playback'
import { key } from './scene'

const el = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const grid = el('#grid'), hint = el('#hint')
const skin = el<HTMLSelectElement>('#skin'), desk = el<HTMLSelectElement>('#desk')
const demo = el<HTMLSelectElement>('#demo'), speed = el<HTMLSelectElement>('#speed')
const mirror = el<HTMLInputElement>('#mirror'), interrupt = el<HTMLInputElement>('#interrupt')
const time = el<HTMLInputElement>('#time'), play = el('#play'), live = el('#live')
const prev = el<HTMLButtonElement>('#prev'), next = el<HTMLButtonElement>('#next')
const moves = catalog('motion', 'peach', 'wood')
const fps = 30
let section: Section = 'motion'
let entries: {canvas: HTMLCanvasElement; player: Playback}[] = []
let page = 0, zoom = -1, tick = 0, last = 150, previous = 0
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
let trial = false

function cards() {
  const list = catalog(section, skin.value, desk.value as MascotDesk)
  if (section === 'motion' || !demo.value) return list
  const { move, moment, duration, personality } = moves[Number(demo.value)]
  return list.map(card => ({ ...card, move, moment, duration, personality }))
}

function transport() {
  play.setAttribute('aria-label', playing ? '暂停' : '播放')
  el('#glyph').setAttribute('d', playing ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4v16l13-8z')
  el('.player').hidden = trial
  live.setAttribute('aria-pressed', String(trial))
  document.body.classList.toggle('live', trial)
  hint.textContent = trial ? '在画面上移动或点击鼠标，按 A、D 或空格试拍。按 Esc 退出，仅响应当前页面。'
    : '点画面放大，按 ← → 逐帧查看，空格播放或暂停。'
}

function seek(frame: number) {
  frame = Math.max(0, Math.min(last, frame))
  for (const entry of entries) {
    const { canvas, player } = entry
    if (frame < tick) {
      player.dispose()
      entry.player = new Playback(canvas, player.card, mirror.checked)
    }
    const p = entry.player
    // 重放输入，不直接跳过按下或松开。只绘制最后一小段过渡。
    for (let k = Math.round(p.time * fps) + 1; k < frame; k++)
      p.frame(k / fps, interrupt.checked, k < frame - 7)
    p.frame(frame / fps, interrupt.checked)
  }
  tick = frame
  time.value = String(tick)
  el('output').textContent = (tick / fps).toFixed(2) + ' / ' + (last / fps).toFixed(2) + ' s'
}

function tile(card: Card, index: number) {
  const button = document.createElement('button')
  button.className = 'tile'
  const name = document.createElement('span')
  name.textContent = card.name
  const canvas = document.createElement('canvas')
  const scale = zoom < 0 ? 1 : 2
  canvas.width = 612 * scale
  const headroom = isFullDesk(card.look.desk) ? 124 : 0
  canvas.height = ((card.look.hat === 'none' ? 352 : 443) + headroom) * scale
  button.append(name, canvas)
  button.onclick = () => {
    if (trial) return
    zoom = zoom === index ? -1 : index
    build(tick)
  }
  grid.append(button)
  return { canvas, player: new Playback(canvas, card, mirror.checked) }
}

function build(at = 0) {
  entries.forEach(e => e.player.dispose())
  grid.replaceChildren()
  const list = cards()
  const count = section === 'skins' || section === 'sets' ? 3 : 6
  const pages = Math.ceil(list.length / count)
  const visible = list.slice(page * count, (page + 1) * count)
  const motion = !!visible[0].duration
  prev.disabled = page === 0
  next.disabled = page === pages - 1
  el('#page').textContent = (page + 1) + ' / ' + pages
  grid.classList.toggle('single', zoom >= 0)
  skin.parentElement!.hidden = !['motion', 'pieces', 'desks'].includes(section)
  desk.parentElement!.hidden = !['motion', 'pieces', 'skins'].includes(section)
  demo.parentElement!.hidden = section === 'motion' || trial
  mirror.parentElement!.hidden = !visible.some(c => isComputer(c.look.desk))
  interrupt.parentElement!.hidden = !motion || trial
  el('nav').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.id === section)))
  time.max = String(last = fps * (motion ? 5 : 6))
  tick = 0
  visible.forEach((card, index) => {
    if (zoom === -1 || zoom === index) entries.push(tile(card, index))
  })
  previous = performance.now()
  if (!trial) seek(at)
  transport()
}

function update(now: number) {
  requestAnimationFrame(update)
  if (document.hidden || (!trial && !playing)) return
  const elapsed = Math.min(200, now - previous)
  if (trial) {
    for (const {player} of entries) player.scene.draw(Math.max(0, elapsed) / 1000)
    previous = now
  } else {
    const period = 1000 / fps / Number(speed.value)
    const steps = Math.floor(elapsed / period)
    if (!steps) return
    previous = now - elapsed % period
    seek((tick + steps) % (last + 1))
  }
}

function changePage(n: number) {
  page = n
  zoom = -1
  trial = false
  build()
}

function pauseAt(n: number) {
  playing = false
  transport()
  seek(n)
}

async function start() {
  await prepareAtlas(el<HTMLImageElement>('#atlas').src)
  for (const [id, title] of Object.entries(sections)) {
    const b = document.createElement('button')
    b.id = id
    b.textContent = title
    b.onclick = () => { section = id as Section; changePage(0) }
    el('nav').append(b)
  }
  for (const [id, item] of Object.entries(cat.skins)) skin.add(new Option(item.name, id))
  for (const id of desks) desk.add(new Option(catLabels[id], id))
  moves.forEach((card, i) => demo.add(new Option(card.name, String(i))))
  skin.value = 'peach'
  desk.value = 'wood'
  prev.onclick = () => changePage(page - 1)
  next.onclick = () => changePage(page + 1)
  for (const input of [skin, desk, demo, mirror, interrupt])
    input.onchange = () => build(input === demo ? 0 : tick)
  play.onclick = () => {
    playing = !playing
    previous = performance.now()
    transport()
  }
  el('#back').onclick = () => pauseAt(tick - 1)
  el('#step').onclick = () => pauseAt(tick + 1)
  time.oninput = () => pauseAt(time.valueAsNumber)
  live.onclick = () => {
    trial = !trial
    live.blur()
    build()
  }
  build(playing ? 0 : 39)
  document.body.dataset.ready = 'true'
  requestAnimationFrame(update)
}

window.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (trial) live.click()
    else if (zoom !== -1) { zoom = -1; build(tick) }
    return
  }
  if (event.metaKey || event.altKey || event.ctrlKey || event.target instanceof HTMLSelectElement) return
  if (trial) {
    const input = key(event.code, true)
    if (!input) return
    event.preventDefault()
    if (!event.repeat) entries.forEach(e => e.player.scene.input(input))
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    pauseAt(tick + (event.key === 'ArrowRight' ? 1 : -1))
  } else if (event.code === 'Space' && event.target === document.body) {
    event.preventDefault()
    play.click()
  }
})
window.addEventListener('keyup', event => {
  if (trial) entries.forEach(e => e.player.scene.input(key(event.code, false)))
})
grid.onpointermove = e => {
  if (!trial || !(e.target instanceof HTMLCanvasElement)) return
  const r = e.target.getBoundingClientRect()
  const nx = 2 * (e.clientX - r.left) / r.width - 1
  const ny = 2 * (e.clientY - r.top) / r.height - 1
  entries.forEach(item => item.player.scene.input({ type: 'mouseMove', nx, ny, positioned: true }))
}
grid.oncontextmenu = e => { if (trial) e.preventDefault() }
grid.onmousedown = e => {
  if (!trial || e.button > 2) return
  e.preventDefault()
  const button = (['left','middle','right'] as const)[e.button]
  entries.forEach(item => item.player.scene.input({ type: 'mouseDown', button }))
}
window.addEventListener('mouseup', e => {
  if (!trial || e.button > 2) return
  const button = (['left','middle','right'] as const)[e.button]
  entries.forEach(item => item.player.scene.input({ type: 'mouseUp', button }))
})
window.addEventListener('blur', () => {
  if (trial) entries.forEach(e => e.player.scene.release())
})
start().catch(err => { hint.textContent = '加载失败 · ' + err.message; throw err })
