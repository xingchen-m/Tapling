import type { Ctx } from '../standard/atlas'
import type { HandTarget, SurfaceState } from './types'
import { box } from './plane'
import { deck, housing, strike, width } from './deck'

type Instrument = 'piano' | 'rgb' | 'hacker'
const start = 11
const count = 14
const step = (width - 2 * start) / count
const center = (key: number) => start + (key + 0.5) * step
const colors = Array.from({ length: count * 3 }, (_, i) =>
  'hsl(' + (i % count * 24 + Math.floor(i / count) * 28) % 360 + ' 86% 68%)',
)

// 键帽的前缘、下沉和接触点使用同一行距。钢琴只需要一排独立的白键和跨排黑键。
function cap(ctx: Ctx, key: number, row: number, down: boolean, color: string | CanvasGradient) {
  const piano = row < 0
  const y = (piano ? 5 : 7 + row * 20) + (down ? 3 : 0)
  box(ctx, center(key) - step / 2 + 1.7, y, step - 3.4, piano ? 59 : 16, 3, color)
}

function pianoBase(ctx: Ctx) {
  housing(ctx, '#2a2636')
  const white = ctx.createLinearGradient(0, 5, 0, 64)
  white.addColorStop(0, '#ddd9e8')
  white.addColorStop(0.3, '#ffffff')
  white.addColorStop(1, '#f5f2fa')
  for (let i = 0; i < count; i++) cap(ctx, i, -1, false, white)
  const black = ctx.createLinearGradient(0, 6, 0, 43)
  black.addColorStop(0, '#4c465e')
  black.addColorStop(1, '#191624')
  for (let i = 1; i < count; i++) {
    if (!blackAt(i)) continue
    box(ctx, start + i * step - 9, 4, 18, 38, 3, black)
    box(ctx, start + i * step - 6, 34, 12, 2, 1, '#6d677e')
  }
}

const blackAt = (i: number) => i % 7 !== 0 && i % 7 !== 3
const covers: Path2D[] = []

function depress(ctx: Ctx, key: number, piano: boolean, hacker: boolean) {
  const row = piano ? -1 : rowOf(key)
  ctx.save()
  if (piano) {
    // 黑键在静态层里，按下白键时只改动它露出的部分。
    let cover = covers[key]
    if (!cover) {
      cover = covers[key] = new Path2D()
      cover.rect(0, 0, width, 70)
      for (const i of [key, key + 1])
        if (blackAt(i)) cover.roundRect(start + i * step - 9, 4, 18, 38, 3)
    }
    ctx.clip(cover, 'evenodd')
  } else {
    // 三排同列对应一个输入分区，整列同时亮起，落爪处另做键帽下沉。
    const opacity = ctx.globalAlpha
    ctx.globalAlpha *= 0.52
    for (let i = 0; i < 3; i++)
      if (i !== row) cap(ctx, key, i, false, hacker ? '#91ffba' : '#fff')
    ctx.globalAlpha = opacity
  }
  cap(ctx, key, row, false, hacker ? '#0e1714' : '#282436')
  cap(ctx, key, row, true, piano ? '#ff9168' : hacker ? '#91ffba' : '#fff')
  ctx.restore()
}

function ledBase(ctx: Ctx, hacker: boolean) {
  if (hacker) housing(ctx, '#0e1714', '#143228', '#0b1715')
  else housing(ctx, '#282436')
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < count; i++) {
      cap(ctx, i, row, false, hacker ? '#162d26' : colors[i + row * count])
      if (hacker) {
        const accent = (i + row * 3) % 5 === 0
        ctx.lineWidth = 2.5
        ctx.strokeStyle = accent ? '#49ffa5' : '#23825b'
        ctx.stroke()
        if (accent) box(ctx, center(i) - 5, 13 + 20 * row, 10, 3, 1, '#49ffa5')
      }
    }
  }
}

// 亮起实际分区，手臂只在各自的内、中、外三处落掌。两只手可以各自长按与回弹。
function pose(key: number, right: boolean, piano: boolean, pressure: number): HandTarget {
  if (pressure < 0.32) return { kind: 'up' }
  const position = key % 7
  const column = position < 3 ? 1 : position > 3 ? 5 : 3
  return strike(center(column + (right ? 7 : 0)), piano ? 52 : 22 + rowOf(key) * 20)
}

const rowOf = (key: number) => Math.floor((key % 7) * 3 / 7)

function keyAt(x: number, y: number) {
  if (y < 4 || y > 67 || x < start || x >= width - start) return
  return Math.floor((x - start) / step)
}

function sweep(ctx: Ctx, state: SurfaceState, hacker: boolean) {
  const { play, alpha, reduced } = state
  if (reduced || !alpha || play.wave < 0.03) return
  const opacity = ctx.globalAlpha
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < count; i++) {
      const distance = Math.abs((i + row * 0.6) / count - play.sweep)
      const power = 1 - Math.min(distance, Math.abs(1 - distance)) * 5
      if (power <= 0) continue
      ctx.globalAlpha = opacity * power * play.wave * alpha * 0.82
      cap(ctx, i, row, false, hacker ? '#53ffa8' : '#fff')
    }
  }
  ctx.globalAlpha = opacity
}

export function keyboardSurface(state: SurfaceState, id: Instrument) {
  const piano = id === 'piano'
  const hacker = id === 'hacker'
  const { play } = state
  const left = play.leftKey >= 0 ? play.leftKey : 3
  const right = play.rightKey >= 7 ? play.rightKey : 10
  const a = pose(left, false, piano, play.left.press)
  const b = pose(right, true, piano, play.right.press)
  return deck(id, a, b, piano ? pianoBase : ctx => ledBase(ctx, hacker), ctx => {
    if (!piano) sweep(ctx, state, hacker)
    if (a.kind === 'strike') depress(ctx, left, piano, hacker)
    if (b.kind === 'strike') depress(ctx, right, piano, hacker)
  }, keyAt)
}
