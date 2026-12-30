// 单向路过只跟随视线。连续两段反向的移动才算抚摸，忽略指针轻微抖动。
export class PettingGesture {
  private x = 0
  private time = -Infinity
  private stroke = 0
  private previous = 0
  private lastHeart = -Infinity

  reset(): void {
    this.time = -Infinity
    this.stroke = this.previous = 0
  }

  move(x: number, now: number): boolean {
    const delta = x - this.x
    const gap = now - this.time
    this.x = x
    this.time = now
    if (gap > 260 || Math.abs(delta) > 42) {
      this.stroke = this.previous = 0
      return false
    }
    if (delta * this.stroke < 0 && Math.abs(this.stroke) >= 12) {
      this.previous = this.stroke
      this.stroke = 0
    }
    this.stroke += delta
    if (this.previous * this.stroke >= 0 || Math.abs(this.stroke) < 12 || now - this.lastHeart < 420) {
      return false
    }
    this.lastHeart = now
    this.previous = 0
    return true
  }
}
