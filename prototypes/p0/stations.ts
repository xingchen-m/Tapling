import { caps } from '../../src/engine/input/keys'
import type { ComputerFrame } from '../../src/characters/cat/desktop/controller'

type Ctx = CanvasRenderingContext2D
export type Mode = 'compact' | 'dual'
const ink = '#66494a'
const accent = '#f37960'
const hit = '#24bda9'
function box(c: Ctx, x: number, y: number, w: number, h: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}

type Cell = { x: number; y: number; w: number; h: number; label: string; special: boolean }
function keyboard(mode: Mode) {
  const mini = mode === 'compact'
  const width = mini ? 1.01 : 1.96
  const height = mini ? .47 : .50
  const x = mini ? .025 : -width / 2
  const y = .355
  const front = new Path2D()
  front.roundRect(x, y, width, height, .064)
  if (mini) front.roundRect(-.963, .356, .90, .464, .102)
  const dx = (width - .07) / (mini ? 7 : 14)
  const dy = (height - .08) / (mini ? 4 : 5)
  function cell(col: number, row: number, span: number, label = '', special = false): Cell {
    return { x: x + width - .035 - col * dx, y: y + height - .03 - row * dy,
      w: span * dx - .009, h: dy - .008, label, special }
  }
  // A compact pad groups two columns together. Keep the real key in the shared input strip.
  const cells: Cell[] = []
  if (mini) {
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        const space = row === 3 && col === 2
        cells.push(cell(space ? 3.5 : col + .5, row + .5, space ? 3 : 1, '', space || (row === 0 && col === 0)))
        if (space) col += 2
      }
    }
  } else {
    for (const k of caps) cells.push(cell(k.x, k.y, k.width, k.label, ['Enter', 'Escape'].includes(k.code)))
  }
  const targets = caps.map((k, i) => {
    if (!mini) return cells[i]
    const row = Math.min(3, Math.floor(k.y))
    const col = Math.min(6, Math.floor(k.x / 2))
    return cells[row * 7 + (row < 3 ? col : col <= 2 ? col : Math.max(2, col - 2))]
  })
  const layer = document.createElement('canvas')
  layer.width = Math.ceil(width * 480)
  layer.height = Math.ceil(height * 480)
  const c = layer.getContext('2d')!
  c.scale(layer.width / width, layer.height / height)
  c.translate(-x, -y)
  box(c, x, y, width, height, .064, ink)
  box(c, x+.018, y+.016, width-.036, height-.06, .047, '#efcbbc')
  for (const k of cells) {
    c.save()
    c.translate(k.x, k.y)
    c.rotate(Math.PI)
    box(c, -k.w/2, -k.h/2, k.w, k.h, .018, ink)
    box(c, -k.w/2, -k.h/2, k.w, k.h-.013, .015, k.special ? accent : '#fff9ed')
    if (k.label) {
      c.scale(.0026, .0026)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = ink
      c.font = 'bold 21px system-ui'
      c.fillText(k.label, 0, -2, k.w * 305)
    } else if (k.w > .20) {
      box(c, -.072, -.012, .144, .012, .006, '#ffdfcd')
    } else {
      box(c, -.009, -.016, .018, .018, .009, k.special ? '#ffdfcd' : '#d7b9ae')
    }
    c.restore()
  }
  return { x, y, width, height, front, targets, layer }
}
const boards = { compact: keyboard('compact'), dual: keyboard('dual') }
export function target(mode: Mode, index: number) {
  return boards[mode].targets[index]
}
export function mouse(f: ComputerFrame) {
  return { x: -.51 + f.x * .30, y: .575 + f.y * .077 }
}
function drawMouse(c: Ctx, f: ComputerFrame, fx: boolean) {
  const { x, y } = mouse(f)
  box(c, -.963, .356, .9, .464, .102, '#c09a8f')
  box(c, -.956, .36, .886, .441, .098, '#f1d9c9')
  c.save()
  c.translate(x, y)
  box(c, -.178, -.149, .356, .382, .16, '#73494736')
  box(c, -.173, -.17, .346, .366, .16, ink)
  box(c, -.154, -.151, .308, .321, .141, '#fffaf1')
  for (let i = 0; i < 2; i++) {
    const pressed = f.pressed & (i ? 4 : 1)
    box(c, i ? .007 : -.151, .004 + (pressed ? .016 : 0), .144, .16, .075, pressed ? hit : '#ffbeaa')
  }
  box(c, -.034, -.025, .068, .142, .035, ink)
  box(c, -.018, -.010, .036, .109, .018, f.pressed & 2 ? hit : '#f2b9a6')
  for (let i = 0; i < 3; i++) box(c, -.018, (i + (1+f.wheel)%1)*.028, .036, .009, .004, ink)
  if (fx && f.clickAge < .28) {
    c.globalAlpha = 1 - f.clickAge / .28
    c.strokeStyle = hit
    c.lineWidth = .022
    c.beginPath()
    c.arc(f.button === 'right' ? .085 : f.button === 'left' ? -.085 : 0, .1, .055 + .68*f.clickAge, 0, 2*Math.PI)
    c.stroke()
  }
  c.restore()
}

export function drawDesk(c: Ctx, mode: Mode, f: ComputerFrame, fx: boolean) {
  const b = boards[mode]
  c.drawImage(b.layer, b.x, b.y, b.width, b.height)
  if (mode === 'compact') drawMouse(c, f, fx)
  else {
    // Mouse activity lives in the keyboard's light bar, without stealing a typing paw.
    box(c, -.82, .81, 1.64, .036, .018, '#966f69')
    box(c, f.x * .87 - .108, .81, .216, .036, .018, f.pressed ? '#85ffe4' : '#ffe1b5')
    for (let i=0; i<3; i++) {
      if (f.pressed & (1<<i)) box(c, (i-1)*.49-.19, .81, .38, .036, .018, '#85ffe4')
    }
  }
  for (const {index, pressure} of f.lit) {
    const k = target(mode, index)
    c.globalAlpha = pressure
    box(c, k.x-k.w/2, k.y-k.h/2, k.w, k.h, .016, hit)
    box(c, k.x-k.w/2+.006, k.y-k.h/2+.012, k.w-.012, k.h-.021, .012, '#93ffe7')
  }
  c.globalAlpha = 1
  return b.front
}

export function drawFeedback(c: Ctx, mode: Mode, f: ComputerFrame) {
  if (mode === 'dual' && f.clickAge < .3) {
    const x = f.button === 'right' ? .49 : f.button === 'left' ? -.49 : 0
    c.save()
    c.globalAlpha = 1 - f.clickAge/.3
    box(c, x - .18 - f.clickAge*.28, .86 + .07*f.clickAge, .36 + .56*f.clickAge, .027, .013, hit)
    c.restore()
  }
  for (const s of f.stamps) {
    const age = f.now - s.at
    const k = target(mode, s.index)
    c.save()
    c.translate(k.x, k.y)
    if (age < .155) {
      c.strokeStyle = hit
      c.globalAlpha = 1 - age/.155
      c.lineWidth = .022
      c.beginPath()
      for (let i = 0; i < 3; i++) {
        const a = Math.PI / 2 + (i-1) * .83
        const r = .063 + age*.32
        c.moveTo(r*Math.cos(a), r*Math.sin(a))
        c.lineTo((r+.05)*Math.cos(a), (r+.05)*Math.sin(a))
      }
      c.stroke()
    }
    if (age < .40) {
      c.globalAlpha = Math.min(1, (.40-age)*5)
      c.translate(0, -.115 - age * .56)
      c.scale(.01, .01)
      c.font = '800 13px system-ui'
      c.lineWidth = 3.7
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.strokeStyle = ink
      c.fillStyle = '#fffdf4'
      c.strokeText(s.label, 0, 0, 21)
      c.fillText(s.label, 0, 0, 21)
    }
    c.restore()
  }
}
