import type { DesktopFrame } from '../../engine/input/desktop'
import type { MascotPersonality } from '../../shared/model'
import { clamp, smooth, temperament, type Beat, type Side } from './behavior'
import { deskEdge, deskTarget } from './desk'

export interface PoseInput {
  beat: Beat
  board: DesktopFrame
  companion: boolean
  both: boolean
  personality: MascotPersonality
  time: number
  blink: number
  gazeX: number
  gazeY: number
  reduced: boolean
  dragging: boolean
  dragVx: number
  pressed: boolean
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * t
const pulse = (t: number, from: number, peak: number, end: number) =>
  smooth(from, peak, t) * (1 - smooth(peak, end, t))

// 身体重心、鱼、两前爪和两后脚分别定位。桌子不跟着身体弹跳，输入落点也不参与呼吸。
export function pose(input: PoseInput) {
  const { beat, board, companion, both, reduced, time, dragging } = input
  const { move, progress: p, side, heat, asleep, sleepy } = beat
  const trait = temperament(input.personality)
  const phase = (n: number) => reduced ? 0 : Math.sin(n)
  const arc = smooth(0, 0.19, p) * (1 - smooth(0.75, 1, p))
  const rise = smooth(0.1, 0.24, p) * (1 - smooth(0.7, 0.95, p))
  const windup = move === 'scream' || move === 'kick' || move === 'wave' ? pulse(p, 0, 0.11, 0.22) : 0
  const landing = move === 'scream' || move === 'kick' ? pulse(p, 0.82, 0.92, 1) : 0
  const panic = move === 'scream' ? rise : 0
  const roll = move === 'kick' ? smooth(0.11, 0.32, p) * (1 - smooth(0.74, 0.97, p)) : 0
  const kick = phase((p - 0.32) * Math.PI * 18) * roll
  const rub = move === 'rub' ? arc : 0
  const love = move === 'smile' ? arc : rub
  const wave = move === 'wave' ? rise : 0
  const palm = move === 'highFive' ? arc : wave
  const hug = move === 'snuggle' ? arc : 0
  const hide = move === 'hide' ? arc : 0
  const peek = move === 'hide' ? pulse(p, 0.4, 0.59, 0.86) : 0
  const cool = move === 'cool' ? arc : 0
  const rest = asleep ? 1 : move === 'doze' ? arc : sleepy * 0.65
  const fish = companion ? 1 : move === 'kick' ? arc : hug || hide
  const pant = heat > 0.96 && !companion
  const joy = Math.max(love, palm, hug, roll)
  const shake = phase(time * 36) * (panic * 2 + heat * 0.65)
  const breathe = phase(time * (asleep ? 1.85 : 3.1)) * (1.5 + rest * 0.8)
  const tilt = dragging ? input.dragVx * 0.18 : 0
  const pressure = (input.pressed ? 4 : 0) + windup * 8 + landing * 6
  const typing = board.lit.length > 0 && !dragging
  const impact = typing && !reduced ? 2.1 : 0
  const foot = companion ? 0 : -28
  const left = deskTarget(-1, board, both)
  const right = deskTarget(1, board, both)
  // 一爪留在鼠标上时，另一爪够到对侧按键要先移肩。键心和鼠标位置不跟着身体移动。
  const mouseSide = board.settings.right ? 1 : -1
  const key = mouseSide > 0 ? left : right
  const reach = companion || both || reduced || dragging || !key.press ? 0
    : mouseSide * smooth(-8, 30, key.x * mouseSide)
  const faceX = input.gazeX * trait.gaze
  const faceY = input.gazeY * trait.gaze
  const jump = 7 * panic + wave * (3 + Math.abs(phase(p * 13)) * 4)
  const lean = shake + rub * side * 6 + (wave || palm) * -side * 5 + peek * -12 + tilt * 47 + reach * 17
  const headX = mix(lean + faceX * 1.8, -49 - kick * 1.4, roll)
  const headY = mix(-17 + breathe + pressure + impact + Math.abs(reach) * 4 - jump + 22 * rest + 7 * cool +
    hug * ((companion ? 4 : -6) + phase(p * 15) * 2) + hide * 10 - peek * 11 + rub * 4, foot - 1 - Math.abs(kick) * 2, roll)
  const headAngle = tilt + reach * 0.13 + rub * side * (0.18 + phase(p * 8) * 0.07) - 0.58 * roll + kick * 0.036 +
    hug * (0.1 + phase(p * 12) * 0.12) + wave * 0.095 - rest * 0.09 - peek * 0.16 - palm * side * 0.055
  const squash = pressure * 0.009 + cool * 0.07 + rest * 0.09 - panic * 0.06
  const headSize = 1 - 0.21 * roll
  const tail = phase(time * (trait.wag + heat * 6 + joy * 4 + panic * 12)) * (0.20 + joy * 0.13) * (1 - rest * 0.8)
  const fishX = mix(hug * 3 + hide * 4, 14 + kick * 3, roll)
  // 先把爪子放到桌沿，再从桌后拿起鱼。侧躺时压低鱼尾，留出后脚的轮廓。
  const gripAt = 0.42
  const grip = smooth(0, gripAt, fish)
  const carryY = companion ? 45 - 17 * hug - 40 * hide + (typing ? 3 : 0) + rest * 7
    : 60 - 47 * smooth(gripAt, 1, fish) - 7 * hide
  const fishY = mix(carryY + peek * 13, foot + 2 - Math.abs(kick) * 3, roll)
  const fishAngle = -0.08 + hug * phase(p * 12) * 0.1 + hide * 0.2 + roll * 0.14 + kick * 0.08

  function arm(s: Side) {
    const target = s < 0 ? left : right
    let x = target.x
    let y = target.y
    let press = target.press
    const knead = companion && (s < 0 ? board.leftContact : board.rightContact) >= 0
    if (fish > 0) {
      const touch = (knead || (companion && board.pressed && s === side)) ? 1 : 0
      const fx = fishX + mix(s * 25, s < 0 ? -12 : 4, roll)
      const fy = (companion ? fishY : Math.min(deskEdge, fishY)) + s * 23 * fishAngle
        + touch * 8 - 6 + roll * s * 16 + hug * 2
      x = mix(x, fx, grip)
      y = mix(y, fy, grip)
      press = touch
    }
    if (!companion) {
      x = mix(x, s * 31, rest)
      y = mix(y, 40, rest)
    }
    const up = s === side ? palm : 0
    x = mix(x, s * (69 + phase(p * 28) * 5), up)
    y = mix(y, -23 + phase(p * 21) * 8, up)
    x = mix(x, s * (72 + phase(p * 38 + s) * 3), panic)
    y = mix(y, -23 + phase(p * 35 + s) * 8, panic)
    if (dragging && !reduced) {
      x = s * 40 - tilt * 35
      y = 44 + s * tilt * 25
      press = 0
    }
    return {
      sx: mix(s * 37 + lean * 0.55 + (s === mouseSide ? 0 : reach * 15), -20 + s * 2, roll),
      sy: mix(12 + pressure * 0.6 - jump * 0.4 + rest * 9, foot + 17 + s * 14, roll),
      x, y, press, pad: Math.max(panic, up),
    }
  }

  return {
    move, progress: p, time, roll, kick, foot, panic, joy, palm, heat, rest, hug, hide, peek, cool, love, tail,
    headX, headY, headAngle, headWidth: headSize * (1 + squash * 0.55), headHeight: headSize * (1 - squash),
    bodyX: mix(lean * 0.45, 10, roll), bodyY: mix(27 + pressure * 0.5 - jump * 0.6, foot + 19, roll),
    bodyAngle: tilt - roll * 1.18, fish, fishX, fishY, fishAngle,
    left: arm(-1), right: arm(1), faceX, faceY, blink: reduced ? 1 : input.blink,
    expression: panic > 0.35 || pant ? 'panic' : dragging ? 'surprise'
      : rest > 0.75 ? 'sleep' : cool > 0.2 ? 'pant'
      : joy > 0.28 ? 'happy' : hide > 0.45 ? 'peek' : heat > 0.28 ? 'focus' : 'normal',
    effort: clamp(windup + landing), dragging, reduced,
  } as const
}

export type PuffPose = ReturnType<typeof pose>

export function hindTarget(p: PuffPose, s: Side) {
  const push = (1 + p.kick * s) / 2
  return {
    sx: mix(26 * s, 42 + s * 8, p.roll),
    sy: mix(53, p.foot + 29 + s * 9, p.roll),
    x: mix(s * 28, s < 0 ? 45 + push * 6 : 82 - push * 4, p.roll),
    y: mix(68, p.foot - (s < 0 ? 21 : 8) - push * 31, p.roll),
    pad: 1, press: 0,
  }
}

// 中途松开或按键抢占时，从上一帧的姿势回到当前目标，不播放剩余剧情。
// 落键和鼠标始终使用当帧设备坐标。长暂停、换桌和减少动态效果直接到位。
export function followPose(previous: PuffPose | undefined, target: PuffPose, dt: number): PuffPose {
  if (!previous || dt > 0.25 || dt < 0 || target.dragging || target.reduced) return target
  const t = 1 - Math.exp(-dt * 25)
  const blend = (from: PuffPose['left'], to: PuffPose['left']) => {
    const speed = to.press ? 1 : 1 - Math.exp(-dt * 35)
    return { ...to, sx: mix(from.sx, to.sx, t), sy: mix(from.sy, to.sy, t),
      x: mix(from.x, to.x, speed), y: mix(from.y, to.y, speed) }
  }
  return {
    ...target,
    headX: mix(previous.headX, target.headX, t), headY: mix(previous.headY, target.headY, t),
    headAngle: mix(previous.headAngle, target.headAngle, t),
    headWidth: mix(previous.headWidth, target.headWidth, t), headHeight: mix(previous.headHeight, target.headHeight, t),
    bodyX: mix(previous.bodyX, target.bodyX, t), bodyY: mix(previous.bodyY, target.bodyY, t),
    bodyAngle: mix(previous.bodyAngle, target.bodyAngle, t), roll: mix(previous.roll, target.roll, t),
    faceX: mix(previous.faceX, target.faceX, t), faceY: mix(previous.faceY, target.faceY, t),
    left: blend(previous.left, target.left), right: blend(previous.right, target.right),
  }
}
