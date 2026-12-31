import type { MascotPersonality } from '../../../shared/model'
import { sampleManner, mannerDuration, type PetGesture } from './manner'

export const signatureDurations = { peekaboo: 3.2, highFive: 2.1 } as const
export type SignatureMove = keyof typeof signatureDurations

export interface CatPose {
  hide: number
  left: number
  right: number
  sway: number
}

export interface SignatureFrame {
  cat: CatPose
  gesture?: PetGesture
}

const resting = Object.freeze({ hide: 0, left: 0, right: 0, sway: 0 })
export const stillPose: SignatureFrame = { cat: resting }

function ease(t: number, a: number, b: number) {
  const v = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return v * v * (3 - 2 * v)
}

// 避免改写旧的姿势，上一帧快照可能仍供命中或拖影使用。
export function poseAt(frame: SignatureFrame, move: SignatureMove, time: number) {
  const duration = signatureDurations[move]
  frame.cat = resting
  frame.gesture = undefined
  if (time <= 0 || time >= duration) return
  if (move === 'peekaboo') {
    // 沉下去时稍停，只露耳尖。先偷偷看一眼，随后弹起来，两只爪子错开半拍。
    const hide = ease(time, 0.08, 0.49) - 0.34 * ease(time, 0.79, 1.11) - 0.66 * ease(time, 1.31, 1.66)
    const lift = ease(time, 1.35, 1.7) - ease(time, 2.64, 3.08)
    const follow = ease(time, 1.56, 1.94) - ease(time, 2.47, 2.98)
    frame.cat = {
      hide: Math.max(0, hide),
      left: lift * (0.94 + 0.06 * Math.sin(14 * time)),
      right: follow * (0.9 - 0.1 * Math.sin(14 * time)),
      sway: -0.54 * hide + lift * 0.82 * Math.sin((time - 1.52) * 10),
    }
  } else {
    // 先蓄力，再向前亮掌。短暂定住，收爪有一次小回弹。
    const push = ease(time, 0.25, 0.51) - ease(time, 1.36, 1.79)
    const rebound = ease(time, 1.65, 1.84) - ease(time, 1.84, 2.08)
    frame.cat = {
      hide: 0.16 * (ease(time, 0, 0.22) - ease(time, 0.22, 0.44)),
      left: push * (0.92 + 0.08 * Math.cos((time - 0.51) * 11)) + 0.14 * rebound,
      right: 0.28 * (ease(time, 0.42, 0.67) - ease(time, 1.18, 1.68)),
      sway: push * (0.38 + 0.55 * Math.sin((time - 0.47) * 9)),
    }
  }
}

// 光标停留只响应一次。输入、拖拽取得控制权时，中止余下动作。
export class CatReaction {
  private move?: SignatureMove | 'manner'
  private spontaneous = false
  private start = 0
  private entered?: number
  private ready = 0
  private right = false

  get autonomous() {
    return !!this.move && this.spontaneous
  }

  stopIdle() {
    if (this.autonomous) this.reset()
  }

  get current() {
    return this.move
  }

  idle(now: number, personality: MascotPersonality, allowPeek: boolean) {
    const action = personality === 'playful' && allowPeek ? 'peekaboo' : 'manner'
    if (now < this.ready) return false
    this.spontaneous = true
    this.move = action
    this.start = now
    this.ready = now + (action === 'manner' ? mannerDuration : signatureDurations[action]) + 0.85
    return true
  }

  reset() {
    this.spontaneous = false
    this.move = undefined
    this.entered = undefined
    this.ready = 0
    this.right = false
  }

  private play(move: SignatureMove, now: number) {
    if (now < this.ready) return
    this.spontaneous = false
    this.move = move
    this.start = now
    this.ready = now + signatureDurations[move] + 0.85
  }

  trigger(move: SignatureMove | 'manner', now: number, right = false) {
    // 每次点击仍有桌面反馈。同侧连点让当前击掌走完，换手则立即重新蓄力。
    if (move === 'highFive' && this.move === move && this.right === right &&
      now - this.start < signatureDurations.highFive) return
    this.reset()
    this.right = right
    if (move === 'manner') {
      this.move = move
      this.start = now
      this.ready = now + mannerDuration
      return
    }
    this.play(move, now)
  }

  update(
    frame: SignatureFrame,
    personality: MascotPersonality,
    now: number,
    available: boolean,
    near: boolean,
  ) {
    frame.cat = resting
    frame.gesture = undefined
    if (!available) {
      this.move = undefined
      this.entered = undefined
      return
    }
    if (!near) this.entered = undefined
    else {
      this.entered ??= now
      if (now - this.entered >= (personality === 'shy' ? 0.1 : 0.29)) {
        this.play('peekaboo', now)
        this.entered = Infinity
      }
    }
    if (this.move) {
      const age = now - this.start
      if (this.move === 'manner') {
        if (age >= mannerDuration) this.move = undefined
        else sampleManner(frame, personality, age)
      } else if (age >= signatureDurations[this.move]) this.move = undefined
      else {
        poseAt(frame, this.move, age)
        if (this.right && this.move === 'highFive') {
          const { left, right, hide, sway } = frame.cat
          frame.cat = { left: right, right: left, hide, sway: -sway }
        }
      }
    }
  }
}
