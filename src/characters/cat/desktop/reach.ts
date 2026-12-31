import type { KeyPosition } from './computer'

// 设备先亮，短按也给爪子留出落键时间。长按停在键心，松开才沿原轨迹收回。
const down = 0.10
const dwell = 0.04
const up = 0.16

export interface ReachFrame {
  readonly x: number
  readonly y: number
  readonly outer: boolean
  readonly progress: number
  readonly returning: boolean
  readonly age: number
  readonly paw: boolean
}

export class KeyReach {
  private target?: KeyPosition
  private start = 0
  private release = Infinity
  private paw = true

  clear() {
    this.target = undefined
  }

  private progress(now: number) {
    return Math.min(1, (now - this.start) / down) - Math.max(0, (now - this.release) / up)
  }

  lift(now: number) {
    if (this.target && this.release === Infinity)
      this.release = Math.max(now, this.start + down + dwell)
  }

  // 匿名键区没有精确键心。切到常规拍击时只让身体回正，旧爪不能补拍。
  select(key: KeyPosition | undefined, now: number) {
    const progress = this.target ? Math.max(0, this.progress(now)) : 0
    if (!key?.edge) {
      if (!progress) return this.clear()
      this.paw = false
      this.start = now - down
      this.release = now - (1 - progress) * up
      return
    }
    const sameSide = this.target?.edge === key.edge
    this.target = key
    this.paw = true
    this.start = now - (sameSide ? Math.min(progress, 0.8) * down : 0)
    this.release = Infinity
  }

  frame(now: number): ReachFrame | undefined {
    if (!this.target || now >= this.release + up) return
    const { x, y, edge } = this.target
    return {
      x, y, outer: edge === 'outer', progress: Math.max(0, this.progress(now)), returning: now > this.release,
      age: Math.max(0, now - this.start - down), paw: this.paw,
    }
  }

  moving(now: number) {
    return !!this.target && (now < this.start + down || (now >= this.release && now < this.release + up))
  }
}
