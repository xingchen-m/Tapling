import type { KeyZone } from '../../../shared/types'

export type WorkCue = { tilt: number; lift: number; glance: number; blink: number }

// 与落掌及回弹窗口一致。长按松开不能当作刚刚打完一串字。
export const strokeWindowMs = 360

function pulse(age: number, start: number, span: number) {
  if (age <= start || age >= start + span) return 0
  return Math.sin(((age - start) * Math.PI) / span)
}

// 只保留本轮节奏和少量状态，绝不保存键序。停顿后观察四周，继续输入立即中断。
export class WorkRhythm {
  private last = -Infinity
  private editing = -Infinity
  private run = 0
  private corrections = 0
  private began = 0
  private rested = -Infinity

  interrupt() {
    this.last = this.editing = -Infinity
    this.run = this.corrections = 0
  }

  release(now: number, all: boolean) {
    if (all || (now - this.last) * 1000 >= strokeWindowMs) this.interrupt()
  }

  strike(now: number, zone: KeyZone) {
    if (now - this.last > 1.5) {
      this.run = 0
      this.began = now
    }
    this.run++
    this.corrections =
      zone === 'backspace' && now - this.last < 0.6 ? this.corrections + 1 : zone === 'backspace' ? 1 : 0
    this.editing = this.corrections >= 3 ? now : -Infinity
    this.last = now
  }

  sample(now: number, idle: number, untilBreak: number): WorkCue | undefined {
    const age = now - this.last
    if (now - this.editing < 0.85) {
      const a = pulse(now - this.editing, 0, 0.85)
      return { tilt: -0.2 * a, lift: 0.055 * a, glance: -0.7 * a, blink: 0 }
    }
    if (this.run < 4 || age > 80 || Math.abs(idle - age) > 0.6) return
    if (age < 0.6) {
      return { tilt: 0, lift: -0.027 * Math.min(1, this.run / 10) * (1 - age / 0.6), glance: 0, blink: 0 }
    }
    if (age < 2.05) {
      const a = pulse(age, 0.6, 1.45)
      return { tilt: 0.09 * a, lift: 0.084 * a, glance: 0.53 * a, blink: 0 }
    }
    if (this.last - this.began > 45 && age < 4 && now - this.rested > 40) this.rested = now
    if (now - this.rested < 2) {
      const a = pulse(now - this.rested, 0, 2)
      return { tilt: -0.15 * a, lift: 0.12 * a, glance: 0, blink: a }
    }
    if (untilBreak > 0 && untilBreak < 1.9) {
      const a = pulse(untilBreak, 0.94, 0.96) - pulse(untilBreak, 0, 0.94)
      return { tilt: a * 0.11, lift: 0.035 * Math.abs(a), glance: a, blink: 0 }
    }
  }
}
