import type { MascotPersonality } from '../../../shared/model'
import type { SignatureFrame } from './signature'

export const mannerDuration = 3.2

export interface PetGesture {
  look: number
  lift: number
  blink: number
}

function ease(t: number, from: number, to: number) {
  const v = Math.max(0, Math.min(1, (t - from) / (to - from)))
  return v * v * (3 - 2 * v)
}

// 性格决定意图，身体决定表达方式。用绝对时间采样。
// 只给画面提供姿势，不能借用用户的真实输入来表演。
export function sampleManner(frame: SignatureFrame, personality: MascotPersonality, t: number) {
  const beat = (start: number, peak: number, end: number) => ease(t, start, peak) - ease(t, peak, end)
  const pose = { look: 0, lift: 0, blink: 0 }
  frame.gesture = pose
  // 用桌沿、藏身深度和两只肉垫来表达情绪。
  const paws = { hide: 0, left: 0, right: 0, sway: 0 }
  frame.cat = paws
  if (personality === 'playful') {
    // 先假寐，接着偷偷睁眼，错开双掌来一次突袭。
    pose.blink = ease(t, 0.12, 0.53) - ease(t, 1.16, 1.27)
    paws.hide = 0.32 * beat(0.08, 0.95, 1.36)
    paws.left = beat(1.1, 1.44, 2.18)
    paws.right = beat(1.44, 1.7, 2.72)
    paws.sway = 0.9 * (paws.right - paws.left)
    pose.lift = 0.76 * beat(1.19, 1.51, 2.45)
  } else if (personality === 'laidBack') {
    paws.hide = 0.43 * beat(0.11, 1.8, 3.16)
    paws.sway = -0.75 * beat(0.24, 1.9, 3.08)
    pose.blink = ease(t, 0.4, 1.05) - ease(t, 2.37, 2.97)
  } else if (personality === 'shy') {
    paws.hide = 0.93 * beat(0.14, 0.63, 2.39) + 0.39 * beat(2.08, 2.45, 3.14)
    paws.sway = beat(1.32, 1.95, 2.59)
    pose.look = -paws.sway
    paws.right = 0.71 * beat(1.64, 2.04, 2.46)
  } else if (personality === 'aloof') {
    pose.look = beat(0.28, 0.91, 2.85)
    paws.left = 0.52 * beat(1.32, 1.72, 2.58)
    pose.blink = 0.7 * beat(1.43, 1.84, 2.67)
    paws.sway = -0.25 * paws.left
  } else if (personality === 'lively') {
    paws.left = beat(0.12, 0.56, 1) + beat(1.1, 1.53, 1.99) + beat(2.03, 2.46, 3.01)
    paws.right = beat(0.55, 1, 1.43) + beat(1.5, 1.99, 2.42) + beat(2.42, 2.7, 3.17)
    paws.sway = paws.right - paws.left
    pose.lift = 0.29 * (paws.left + paws.right)
  } else {
    paws.left = 0.86 * beat(0.63, 1.39, 2.65)
    paws.sway = -0.85 * beat(0.12, 1.02, 2.26) + 0.56 * beat(1.74, 2.4, 3.15)
    pose.look = paws.sway
    pose.lift = 0.49 * beat(0.24, 1.48, 2.55)
  }
}
