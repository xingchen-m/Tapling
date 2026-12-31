import { width, height, rim, sheet } from './cat'
import type { Cells } from './scene'

export function get<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T
}

export function pressed(el: HTMLElement, value: boolean) {
  el.setAttribute('aria-pressed', String(value))
}

// 只提取 P0 原始底图中头部的墨线。在画布之外叠放，开关不会污染对照像素。
export function trace(image: HTMLCanvasElement) {
  const ctx = sheet()
  ctx.drawImage(image, 0, 0)
  const pixels = ctx.getImageData(0, 0, width, height)
  const data = pixels.data
  for (let i = 0; i < data.length; i += 4) {
    const x = (i / 4) % width, y = Math.floor(i / 4 / width)
    const keep = x >= 168 && x <= 510 && y < rim(x) - 5
    data[i + 3] = keep ? (1 - data[i] / 255) * data[i + 3] * 0.92 : 0
    data[i] = 0
    data[i + 1] = 142
    data[i + 2] = 255
  }
  ctx.putImageData(pixels, 0, 0)
  return 'url("' + ctx.canvas.toDataURL() + '")'
}

const desks = [['wood', '原木桌', 'board'], ['bongo', '邦戈鼓', 'drums'], ['pc', '经典电脑桌', 'keyboard']] as const
type Desk = keyof Cells
const root = document.body
const board = get('boardView')

export function createView(hint: () => void) {
  let focused: Desk | undefined
  function zoom(which?: Desk) {
    focused = focused === which ? undefined : which
    board.classList.toggle('zoomed', !!focused)
    for (const [id, name] of desks) {
      const active = focused === id
      const btn = get(id)
      pressed(btn, active)
      btn.title = (active ? '返回六格对比' : '放大' + name)
      btn.querySelector('.expand use')!.setAttribute('href', active ? '#shrink' : '#zoom')
      board.querySelectorAll('[data-desk="' + id + '"]').forEach(el => el.classList.toggle('show', active))
    }
    hint()
  }
  const cells = {} as Cells
  desks.forEach(([desk, name, icon], col) => {
    const style = '--col:' + (col + 2) + ';--desk:' + (col + 1)
    const btn = document.createElement('button')
    btn.className = 'column'
    btn.id = desk
    btn.style.cssText = style
    btn.innerHTML = '<svg><use href="#' + icon + '"/></svg>' + name + '<svg class="expand"><use href="#zoom"/></svg>'
    btn.onclick = () => zoom(desk)
    board.append(btn)
    function add(index: number) {
      const label = index === 0 ? '白猫' : '桃桃'
      const cell = document.createElement('figure')
      cell.className = index ? 'cell peachCell' : 'cell'
      cell.style.cssText = style + ';--row:' + (index + 2)
      cell.dataset.desk = desk
      cell.dataset.skin = label
      const stage = document.createElement('div')
      stage.className = 'stage'
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      canvas.id = desk + (index ? '-peach' : '-white')
      canvas.setAttribute('aria-label', label + ' · ' + name)
      stage.append(canvas)
      cell.append(stage)
      cell.onclick = () => {
        if (!root.hasAttribute('data-live')) zoom(desk)
      }
      board.append(cell)
      return canvas
    }
    cells[desk] = [add(0), add(1)]
  })
  zoom()
  const actual = (on: boolean) => {
    pressed(get('pet'), on)
    pressed(get('fit'), !on)
    root.toggleAttribute('data-actual', on)
    hint()
  }
  get('pet').onclick = () => actual(true)
  get('fit').onclick = () => actual(false)
  get('guide').onclick = () => {
    pressed(get('guide'), root.toggleAttribute('data-guide'))
    hint()
  }
  return { cells, close: () => zoom() }
}
