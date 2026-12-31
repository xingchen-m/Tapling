import type { MascotPersonality } from '../../../../shared/model'
import type { Pastime } from '../../../../shared/types'

export interface PastimeFrame {
  readonly kind: Pastime
  readonly progress: number
  readonly amount: number
  readonly returning?: boolean
}

const choices: Pastime[] = ['draw', 'read', 'drink', 'play', 'snack', 'game']
const favorite: Record<MascotPersonality, Pastime> = {
  playful: 'play', lively: 'play', curious: 'draw', laidBack: 'drink', shy: 'read', aloof: 'read',
}

function ramp(age: number, duration: number) {
  const t = Math.max(0, Math.min(1, age / duration))
  return t * t * (3 - 2 * t)
}

type Playing = { start: number; kind: Pastime; duration: number; manual: boolean; last?: PastimeFrame }
type Retiring = { start: number; leaving: PastimeFrame }

// 一个时间点只能有一件道具。被打断时冻结最后一帧的动作进度，退场仅改变显示量。
export class PastimeTimeline {
  private current?: Playing | Retiring
  private previous?: Pastime

  get busy() {
    return !!this.current
  }

  get playing() {
    return !!this.current && 'kind' in this.current
  }

  clear() {
    this.current = undefined
  }

  preview(kind: Pastime, now: number) {
    this.current = { kind, start: now, duration: 5, manual: true }
  }

  idle(now: number, idleSeconds: number, mood: MascotPersonality, scale: number, random: () => number) {
    const preferred = favorite[mood]
    const pool = [...choices, preferred].filter(kind => kind !== this.previous)
    const kind = this.previous ? pool[Math.floor(random() * pool.length)] : preferred
    const duration = Math.min(45 - idleSeconds, (kind === 'drink' || kind === 'snack' ? 5 : 8) * scale)
    this.current = { kind, start: now, duration, manual: false }
    this.previous = kind
    return duration
  }

  interrupt(now: number) {
    if (!this.current || 'leaving' in this.current) return false
    const { last } = this.current
    // 点播后尚未显示就被打断，不能闪回上一个动作。
    this.current = last?.amount ? { start: now, leaving: last } : undefined
    return !!this.current
  }

  sample(now: number, idleSeconds: number): PastimeFrame | undefined {
    const current = this.current
    if (!current) return
    const age = now - current.start
    if ('leaving' in current) {
      const amount = current.leaving.amount * (1 - ramp(age, 0.28)) ** 3
      if (amount > 0) return { ...current.leaving, amount, returning: true }
    } else if (age < current.duration && (current.manual || idleSeconds < 45)) {
      const { kind, duration } = current
      const amount = ramp(age, 0.45) * ramp(duration - age, 0.45)
      current.last = { kind, progress: age / duration, amount }
      return current.last
    }
    this.current = undefined
  }
}
