import type { KeyZone } from '../../shared/types'

// 逻辑键面只用于绘图和窗口内试玩。跨应用默认只知道分区。
export interface Cap {
  code: string
  label: string
  zone: KeyZone
  x: number
  y: number
  width: number
}
export const caps: Cap[] = []
const indices = new Map<string, number>()
const rows = [
  'Escape:esc:1.4 1 2 3 4 5 6 7 8 9 0 Backspace:⌫:2.6',
  'Tab:tab:1.8 Q W E R T Y U I O P BracketLeft:[ Minus:−:1.2',
  'CapsLock:⇪:2 A S D F G H J K L Enter:↵:3',
  'ShiftLeft:⇧:2.5 Z X C V B N M Comma:, Period:. ArrowUp:↑ ShiftRight:⇧:1.5',
  'ControlLeft:⌃:1.5 AltLeft:⌥:1.5 MetaLeft:⌘:1.5 Space:␣:5 AltRight:⌥:1.5 ArrowLeft:← ArrowDown:↓ ArrowRight:→',
]
const special: Record<string, KeyZone> = {
  Space: 'space',
  Enter: 'enter',
  Backspace: 'backspace',
  ShiftLeft: 'mod',
  ShiftRight: 'mod',
  ControlLeft: 'mod',
  AltLeft: 'mod',
  AltRight: 'mod',
  MetaLeft: 'mod',
}
for (const [row, layout] of rows.entries()) {
  let x = 0
  for (const part of layout.split(' ')) {
    const [id, label = id, weight = '1'] = part.split(':')
    const code = id.length > 1 ? id : (/[0-9]/.test(id) ? 'Digit' : 'Key') + id
    const width = Number(weight)
    const zone =
      special[code] ??
      (x < 6.6
        ? row < 2
          ? 'leftTop'
          : row === 2
            ? 'leftMid'
            : 'leftBot'
        : row < 2
          ? 'rightTop'
          : row === 2
            ? 'rightMid'
            : 'rightBot')
    indices.set(code, caps.length)
    caps.push({ code, label, zone, x: x + width / 2, y: row + 0.5, width })
    x += width
  }
}
export function capIndex(code: string) {
  return indices.get(code === 'NumpadEnter' ? 'Enter' : code)
}
const representative: Record<KeyZone, string> = {
  leftTop: 'KeyE',
  leftMid: 'KeyF',
  leftBot: 'KeyC',
  rightTop: 'KeyI',
  rightMid: 'KeyK',
  rightBot: 'KeyM',
  mod: 'ShiftLeft',
  backspace: 'Backspace',
  space: 'Space',
  enter: 'Enter',
}
export function zoneCap(zone: KeyZone) {
  return indices.get(representative[zone])!
}
