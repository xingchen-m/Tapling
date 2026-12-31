import { capIndex, caps } from '../../../engine/input/keys'
import type { KeyZone } from '../../../shared/types'
import { codes, frames } from './atlas.json'

export const keys = codes.map((code, i) => {
  const light = frames[`keyboard/${i}` as keyof typeof frames]
  const hand = frames[`hand/${i}` as keyof typeof frames]
  return { code, index: capIndex(code)!, light, hand, x: light.x + light.w / 2, y: light.y + light.h / 2 }
})

const byZone: Record<KeyZone, string> = {
  leftTop: 'Digit2', leftMid: 'KeyS', leftBot: 'KeyA',
  rightTop: 'Digit6', rightMid: 'KeyE', rightBot: 'KeyD',
  space: 'Space', enter: 'KeyR', backspace: 'Digit7', mod: 'KeyQ',
}
const arrows: Record<string, string> = {
  ArrowLeft: 'KeyA', ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowRight: 'KeyD',
}

// 一种键区只需一个演示落点。灯光和落爪可共用它，浮字仍由输入通道决定。
const targets = caps.map(({ code, zone }) =>
  keys.find(k => k.code === code || k.code === arrows[code]) ?? keys.find(k => k.code === byZone[zone])!,
)
export const keyFor = (index: number) => targets[index]

export function hitKey(x: number, y: number) {
  // 帽面是平行四边形。先消去每排的斜率，再在重叠的包围盒中选择最近的键。
  let nearest = 1.12
  let result: number | undefined
  for (const key of keys) {
    const dx = x - key.x, dy = y - key.y
    const u = (dx + dy * 0.42) / (key.light.w * 0.45)
    const v = (dy - dx * 0.205) / (key.light.h * 0.47)
    const distance = Math.max(Math.abs(u), Math.abs(v))
    if (distance < nearest) {
      nearest = distance
      result = key.index
    }
  }
  return result
}

// 整张工位翻面时，沿键盘自身的纵轴再翻一次，保留字符的朝向。该反射也是命中的逆变换。
const angle = Math.atan2(33, 150)
const cos = Math.cos(2 * angle), sin = Math.sin(2 * angle)
export const reflection = {
  a: -cos, b: -sin, c: -sin, d: cos,
  e: 384 * (1 + cos) + 285 * sin, f: 285 * (1 - cos) + 384 * sin,
}

export function boardPoint(x: number, y: number) {
  const m = reflection
  return { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f }
}

// 右爪只从 P0 的十五种完整轮廓选取，桌面和按压分区独立响应，不拉伸掌心。
export function nearestHand(x: number, y: number) {
  let nearest = keys[0]
  let best = Infinity
  for (const key of keys) {
    const dx = key.x - x, dy = key.y - y
    const distance = dx * dx + dy * dy
    if (distance < best) {
      nearest = key
      best = distance
    }
  }
  return nearest.hand
}

// 左手工位下每个键沿用相邻的原始拍击帧，避免将倒置的字母直接镜像。
const opposite = keys.map(key => {
  const p = boardPoint(key.x, key.y)
  return nearestHand(p.x, p.y)
})

export function pressedHand(index: number, mirrored: boolean) {
  if (index < 0) return frames.up
  const key = keyFor(index)
  return mirrored ? opposite[keys.indexOf(key)] : key.hand
}
