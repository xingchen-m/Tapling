export interface BlinkState {
  time: number
  nextBlink: number
  progress: number
}

export function createBlinkState(initialDelay = 2.4): BlinkState {
  return { time: 0, nextBlink: initialDelay, progress: 0 }
}

export function stepBlink(state: BlinkState, dt: number, random = Math.random): number {
  state.time += dt
  if (state.time >= state.nextBlink) {
    state.progress += dt * 7.5
    if (state.progress >= 1) {
      state.progress = 0
      // 偶发双眨眼让待机神态更自然。
      state.nextBlink = state.time + (random() < 0.22 ? 0.28 : 2.3 + random() * 2.8)
    }
  }
  return state.progress <= 0 ? 1 : Math.max(0.06, Math.abs(Math.cos(state.progress * Math.PI)))
}

// 以计划时间为基准，保留刷新周期的余量。档位切换和长时间停顿后重新对齐。
export class FrameClock {
  private next = 0
  private interval = 0

  // 低帧率时提前一个刷新周期唤醒，保留 due 的余量修正。
  wait(now: number) {
    return Math.max(0, this.next - now - 17)
  }

  due(now: number, interval: number) {
    if (interval !== this.interval || now >= this.next + interval) {
      this.interval = interval
      this.next = now
    }
    // rAF 时间戳会有取整误差，避免刚好差零点几毫秒就错过整帧。
    if (now + 1 < this.next) return false
    this.next += interval
    return true
  }
}
