import { caps } from '../../../engine/input/keys'
import type { MascotDesk } from '../../../shared/model'
import type { Point } from '../../../shared/types'
import type { ComputerFrame } from './controller'
import type { HandTarget, Surface } from '../surfaces/types'
import { inPanel, plane, rim, slope } from '../surfaces/plane'

export const computers = ['rose', 'computer', 'office', 'gaming', 'terminal'] as const satisfies readonly MascotDesk[]
type ComputerDesk = (typeof computers)[number]
export type FullDesk = Exclude<ComputerDesk, 'computer'>

export function isComputer(id?: MascotDesk): id is ComputerDesk {
  return computers.some(desk => desk === id)
}

export function isFullDesk(id?: MascotDesk): id is FullDesk {
  return id !== 'computer' && isComputer(id)
}

// 14 个逻辑列、五排键帽。以猫咪视角建模，键盘翻面时抵消外层镜像，字形与方向保持一致。
export const board = { w: 317, h: 80, r: 10 }
const startX = 271, startY = rim(startX) + 4
const row = (board.h - 12) / 5
const col = (board.w - 14) / 14
export const keycaps = caps.map(cap => ({
  x: 7 + cap.x * col, y: 5 + cap.y * row,
  w: cap.width * col - 1.7, h: row - 1, hitWidth: cap.width * col, label: cap.label,
}))

function keyboard(right: boolean) {
  const sign = right ? 1 : -1
  const x = right ? 0 : board.w
  const mat = plane(startX + x - 0.36 * board.h, startY + slope * x + board.h, sign, slope * sign, 0.36, -1)
  const keys = keycaps.map(cap => {
    const p = mat.project(cap.x, cap.y)
    // 普通拍击与减少动态效果仍用 P0 手型。边缘键另保留真实键心供探身使用。
    const hand: HandTarget = {
      kind: 'strike',
      x: Math.max(346, Math.min(505, p.x)),
      y: Math.max(238, Math.min(323, p.y)),
    }
    const edge = p.x > hand.x ? 'outer' as const : p.x < hand.x ? 'inner' as const : undefined
    return { ...p, hand, edge }
  })
  return { mat, keys }
}
const keyboards = [keyboard(false), keyboard(true)]
export const keyboardFor = (right: boolean) => keyboards[Number(right)]
export type KeyPosition = ReturnType<typeof keyboardFor>['keys'][number]
export const mousePad = { mat: plane(50, rim(50) + 3), w: 208, h: 102, r: 16 }

// 鼠标垂直方向朝向猫咪，滚轮、按键、点击光环与命中均在该局部空间内。
const turn = 0.57, cos = Math.cos(turn), sin = Math.sin(turn)
export const mouseBody = { w: 68, h: 83, r: 31 }
export const mouseButtons = { left: 16, right: -16, middle: 0 }

export function mouseTarget(f: ComputerFrame, reduced: boolean) {
  const dir = f.settings.right ? -1 : 1
  return {
    kind: 'mouse' as const,
    fx: 0.5 + (reduced ? 0 : dir * f.x * 0.37),
    fy: 0.5 + (reduced ? 0 : f.y * 0.29),
  }
}

export function layout(arm: Point, right: boolean) {
  const sign = right ? -1 : 1
  // P0 给出的是原始鼠标图层左上角。背壳落在掌心下，按键与滚轮从指尖露出。
  const mouse = plane(arm.x + 58, arm.y + 35, cos * sign, sin * sign, -sin, cos)
  return { mouse, keyboard: keyboardFor(right) }
}

export function hitComputer(pos: ReturnType<typeof layout>, x: number, y: number): ReturnType<Surface['hit']> {
  const p = pos.mouse.local(x, y)
  const { w, h, r } = mouseBody
  if (inPanel(p.x + w / 2, p.y + h / 2, w, h, r)) {
    return { device: Math.abs(p.x) <= 6 ? 'middle' : p.x > 0 ? 'left' : 'right' }
  }
  const hit = hitKeyboard(pos.keyboard.mat, x, y)
  if (hit) return hit
  const pad = mousePad.mat.local(x, y)
  if (inPanel(pad.x, pad.y, mousePad.w, mousePad.h, mousePad.r)) return {}
}

export function hitKeyboard(mat: ReturnType<typeof plane>, x: number, y: number): ReturnType<Surface['hit']> {
  const key = mat.local(x, y)
  if (inPanel(key.x, key.y, board.w, board.h, board.r)) {
    const index = keycaps.findIndex(k => Math.abs(k.x - key.x) <= k.hitWidth / 2 && Math.abs(k.y - key.y) <= row / 2)
    return index < 0 ? {} : { device: index }
  }
}
