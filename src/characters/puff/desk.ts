import type { DesktopFrame } from '../../engine/input/desktop'
import { capIndex, caps } from '../../engine/input/keys'
import type { PuffSkin } from './skins'
import { fill, oval, rim, shape, stroke, type Ctx, type PuffHits } from './drawing'
import type { Side } from './behavior'

const rows = [
  ['Escape', 'KeyW', 'KeyE', 'KeyT', 'KeyU', 'KeyI', 'Backspace'],
  ['KeyA', 'KeyS', 'KeyD', 'KeyG', 'KeyJ', 'KeyK', 'Enter'],
  ['ShiftLeft', 'KeyZ', 'Space', 'ArrowLeft', 'ArrowRight'],
]
export const deskEdge = 36

// 小键盘上 19 个可点的键。命中、亮起和爪尖共用键心，空格为三倍宽。
export const keys = rows.flatMap((row, y) => {
  let col = 0
  return row.map(code => {
    const width = code === 'Space' ? 3 : 1
    const x = (col + width / 2 - 3.5) * 17
    col += width
    return { cap: capIndex(code)!, x, y: (y - 1) * 13, w: width * 17 - 3 }
  })
})

const keyMap = caps.map((cap, index) => {
  const exact = keys.find(key => key.cap === index)
  if (exact) return exact
  const row = cap.y < 2 ? 0 : cap.y < 3 ? 1 : 2
  const x = (cap.x / 14 - 0.5) * 119
  return keys.filter(key => key.y === (row - 1) * 13 && key.w < 20)
    .reduce((closest, key) => Math.abs(key.x - x) < Math.abs(closest.x - x) ? key : closest)
})

export function layout(board: DesktopFrame) {
  const side: Side = board.settings.right ? 1 : -1
  return {
    side, x: -side * 21, y: 59,
    mx: side * 75 + board.x * 7, my: 60 + board.y * 5,
  }
}

export function deskTarget(side: Side, board: DesktopFrame, both: boolean) {
  const desk = layout(board)
  if (side === desk.side && !both) {
    return { x: desk.mx, y: desk.my - 5 + (board.pressed ? 4 : 0), press: board.pressed ? 1 : 0 }
  }
  const contact = both ? side === -1 ? board.leftContact : board.rightContact : board.contact
  const key = keyMap[contact]
  if (!key) return { x: desk.x + side * (both ? 27 : 12), y: 31, press: 0 }
  const offset = both && key.w > 20 ? side * 13 : 0
  return { x: desk.x + key.x + offset, y: desk.y + key.y - 5, press: 1 }
}

function round(x: number, y: number, w: number, h: number, r: number) {
  const p = new Path2D()
  p.roundRect(x, y, w, h, r)
  return p
}

let deck: ReturnType<typeof buildDeck> | undefined
function buildDeck() {
  const faces = new Path2D()
  const caps = keys.map(key => {
    faces.roundRect(key.x - key.w / 2, key.y - 5, key.w, 10, 3)
    return round(key.x - key.w / 2, key.y - 5, key.w, 10, 3)
  })
  return {
    bottom: round(-65, -17, 130, 46, 9), top: round(-65, -23, 130, 46, 9),
    mouse: round(-18, -21, 36, 43, 17), faces, caps,
  }
}

export function drawDesk(ctx: Ctx, board: DesktopFrame, skin: PuffSkin, dark: boolean, hits?: PuffHits) {
  const { x, y, mx, my } = layout(board)
  const { ink, shell, edge, accent } = skin
  const art = deck ??= buildDeck()
  const edgeLine = 'M-106 36 Q-28 34 106 36'
  if (dark) stroke(ctx, edgeLine, '#fffaf4', 8)
  stroke(ctx, edgeLine, ink, 3.9)

  ctx.save()
  ctx.translate(x, y)
  if (dark) rim(ctx, art.bottom, 3.8)
  shape(ctx, art.bottom, edge, ink, 3.8)
  shape(ctx, art.top, shell, ink, 3.8, dark)
  fill(ctx, art.faces, '#fffdf7')
  stroke(ctx, art.faces, ink, 1.9)
  hits?.mark('body', art.bottom)
  hits?.mark('body', art.top)
  hits?.markKeys(art.top, keys, art.caps)
  for (const { index, pressure } of board.lit) {
    const key = keyMap[index]
    if (!key) continue
    const p = art.caps[keys.indexOf(key)]
    ctx.save()
    ctx.globalAlpha *= pressure
    if (board.settings.depress) {
      fill(ctx, p, ink)
      ctx.translate(0, 1.7)
    }
    shape(ctx, p, accent, ink, 1.9)
    ctx.restore()
  }
  ctx.restore()

  ctx.save()
  ctx.translate(mx, my)
  if (board.pressed) ctx.scale(1.04, 0.94)
  shape(ctx, art.mouse, shell, ink, 3.7, dark)
  hits?.mark('mouse', art.mouse)
  if (board.pressed & 5) {
    ctx.save()
    ctx.clip(art.mouse)
    ctx.fillStyle = accent
    if (board.pressed & 1) ctx.fillRect(-17, -20, 17, 20)
    if (board.pressed & 4) ctx.fillRect(0, -20, 17, 20)
    ctx.restore()
  }
  stroke(ctx, 'M0 -20V0M-17 0H17', ink, 2.5)
  oval(ctx, 0, -9, 3.7, 6.2, ink)
  oval(ctx, 0, -9 + board.wheel * 3, 1.9, 3.3, board.pressed & 2 ? accent : edge)
  ctx.restore()
}

// 只在按键来源允许并且当前仍启用相应模式时显示字形，普通分区始终显示圆点。
export function drawKeyHint(ctx: Ctx, board: DesktopFrame, skin: PuffSkin) {
  if (!board.lit.length) return
  const entry = board.lit[board.lit.length - 1]
  const key = caps[entry.index]
  const { game, letters } = board.settings
  const named = entry.exact && game && (/^(Key[WASD]|Arrow(Left|Right|Up|Down)|Space|Escape)$/.test(key.code) ||
    (letters && /^(Key[A-Z]|Digit[0-9])$/.test(key.code)))
  ctx.save()
  ctx.translate(board.settings.right ? -91 : 91, -22)
  ctx.globalAlpha *= entry.pressure
  shape(ctx, 'M-9 -10H9Q14 -10 14 -5V5Q14 10 9 10H3L-1 14L-4 10H-9Q-14 10 -14 5V-5Q-14 -10 -9 -10Z',
    skin.shell, skin.ink, 2.6)
  if (named) {
    ctx.font = '800 12px system-ui'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = skin.ink
    ctx.fillText(key.label, 0, 0, 23)
  } else oval(ctx, 0, 0, 3.3, 3.3, skin.ink)
  ctx.restore()
}
