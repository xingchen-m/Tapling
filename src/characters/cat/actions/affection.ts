import type { MascotHit } from '../../../engine/geometry'
import type { MascotPersonality } from '../../../shared/model'

export interface TouchPose {
  lean: number
  lift: number
  hat: number
  tuck: number
  blink: number
  cuddle: number
}

type Part = NonNullable<MascotHit['part']>
const affection = {
  playful: 1.2,
  curious: 0.93,
  lively: 1.3,
  laidBack: 0.6,
  shy: -0.8,
  aloof: 0.32,
}

// 连续抚摸才会蹭手。手离开后短暂抬头，逐渐放松，不改变系统指针。
export class Affection {
  private at = -Infinity
  private count = 0
  private part: Part = 'forehead'
  private side = 1

  touch(time: number, part: Part, x: number) {
    const stroke = part === 'forehead' || part === 'cheek'
    this.count = stroke ? (time - this.at < 1.4 ? this.count + 1 : 1) : 0
    this.at = time
    this.side = x < 0 ? -1 : 1
    this.part = part
    return this.count
  }

  reset() {
    this.at = -Infinity
    this.count = 0
  }

  sample(time: number, mood: MascotPersonality): TouchPose | undefined {
    const age = time - this.at
    const span = this.count > 1 ? 1.9 : 0.78
    if (age >= span) return
    const t = age / span
    const intensity = Math.sin(t * Math.PI)
    const flick = Math.sin(t * 4 * Math.PI) * (1 - t)
    const reach = Math.min(1, this.count / 3)
    const stroke = reach * affection[mood]
    const rub = this.part === 'cheek' ? 0.074 : 0.033 + 0.069 * stroke
    const peek = Math.sin(Math.max(0, t - 0.5) * Math.PI * 2)
    return {
      lean: this.side * (this.part === 'ear' ? 0.045 * flick : intensity * rub),
      lift: this.part === 'nose' ? -0.096 * intensity : stroke * (0.052 * intensity + 0.046 * peek),
      tuck: this.part === 'nose' ? intensity * 0.12 : mood === 'shy' ? intensity * reach * 0.15 : 0,
      hat: this.part === 'hat' || this.part === 'ear' ? flick * 0.22 * this.side : 0,
      blink: mood === 'aloof' || this.part === 'nose' ? intensity : 0,
      cuddle: this.count >= 3 && mood !== 'aloof' ? intensity * Math.min(1, this.count * 0.24) : 0,
    }
  }
}
