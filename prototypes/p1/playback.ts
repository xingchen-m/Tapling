import { standard } from '../p0/mver/config.json'
import type { Frame } from './scene'

// 以画面方向区分左右。双手桌面响应拍击，电脑桌始终遵循 P0 的鼠标手和键盘手分工。
const names = new Map<string, number>()
for (const [i, [key]] of standard.keyboard.entries()) {
  const code = key === 32 ? 'Space' : (key < 65 ? 'Digit' : 'Key') + String.fromCharCode(key)
  names.set(code, i)
}
const leftKeys = new Set(['KeyA', 'KeyQ', 'KeyW', 'KeyS', 'Digit1', 'Digit2', 'Digit3'])
const buttons = [[1, 'mouse_left'], [2, 'mouse_right'], [24, 'mouse_side']] as const

export function sample(codes: Set<string>, mask: number, x = 0.5, y = 0.5, face = -1): Frame {
  let right = !!(mask & 2)
  let left = !!(mask & 1)
  const ordered: number[] = []
  for (const key of codes) {
    const index = names.get(key)
    if (index === undefined) continue
    ordered.push(index)
    if (leftKeys.has(key) || key === 'Space') left = true
    if (!leftKeys.has(key)) right = true
  }
  const hand = ordered.at(-1) ?? -1
  return {
    left, right, x, y, face, hand,
    keys: ordered.sort((a, b) => a - b),
    buttons: buttons.filter(([bits]) => mask & bits).map(([, name]) => name),
  }
}

export function bound(code: string) {
  return names.has(code) || ['Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Quote'].includes(code)
}

const stops = [
  ['双爪抬起', 0, [], 0],
  ['左拍', 1150, [], 1],
  ['右拍', 2180, ['KeyD'], 0],
  ['双拍', 3200, ['Space'], 1],
  ['鼠标近端', 6000, [], 0, 1],
  ['鼠标远端', 7800, [], 0, 0],
  ['W + A', 9300, ['KeyW', 'KeyA'], 0],
  ['键鼠同按', 10450, ['KeyW', 'KeyA'], 1],
] as const

export const cues = stops.map(([label, at, keys, mask, mouse = 0.5]) =>
  ({ label, at, frame: sample(new Set<string>(keys), mask, mouse, mouse) }))
export const duration = 12000

function ease(t: number) {
  const u = Math.max(0, Math.min(1, t))
  return u * u * (3 - 2 * u)
}

const [up, left, right, both, near, far, chord, click] = cues
const releaseA = sample(new Set(['KeyW']), 0)
const beats = [left, right, left, right]

function travel(from: Frame, to: Frame, t: number) {
  const u = ease(t)
  return { ...from, x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u }
}

// 快速拍击使用原稿的翻掌切帧，鼠标才需要连续轨迹。每个定位点与播放经过该时刻的帧相同。
export function at(ms: number) {
  const cue = cues.findLast(c => c.at <= ms) ?? up
  const t = ms - cue.at
  if (cue === both && t >= 780) {
    // 慢速左右拍和双拍之后，用同样的输入连拍四下，每次松开都能看到肉垫。
    const beat = t - 780
    if (beat < beats.length * 250) return beat % 250 < 150 ? beats[Math.floor(beat / 250)].frame : up.frame
    const start = both.at + 780 + beats.length * 250
    return travel(up.frame, near.frame, (ms - start) / (near.at - start))
  }
  if ((cue === left || cue === right || cue === both) && t >= 560) return up.frame
  if ((cue === near || cue === far) && t > 420) {
    const end = cue === near ? far : chord
    return travel(cue.frame, cue === near ? far.frame : up.frame, (t - 420) / (end.at - cue.at - 420))
  }
  if (cue === click && t >= 800) return t < 1180 ? releaseA : up.frame
  return cue.frame
}
