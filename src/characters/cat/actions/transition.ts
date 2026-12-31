const axes = ['x', 'y', 'tilt', 'squash', 'lookX', 'lookY', 'leftEye', 'rightEye'] as const
type Posture = Record<(typeof axes)[number], number>

// 保存上次实际画出的姿势。换动作只衰减起点偏差，新动作从首帧就按自己的时间推进。
// 不插值爪位、设备或命中区域。连续打断时从屏幕上的中间姿势重新起算。
export class PostureTransition {
  private readonly last = new Float64Array(axes.length)
  private readonly delta = new Float64Array(axes.length)
  private previous = ''
  private time = -Infinity
  private start = -Infinity
  private duration = 0
  private phase = ''
  private now = 0
  private hidden = false
  clipping = false

  reset() {
    this.time = this.start = -Infinity
    this.clipping = this.hidden = false
  }

  begin(phase: string, now: number, hidden: boolean, immediate: boolean) {
    if (immediate || now - this.time > 250 || now < this.time) this.reset()
    this.phase = phase
    this.now = now
    this.clipping =
      hidden || (this.hidden && !immediate) || (this.clipping && now < this.start + this.duration)
    this.hidden = hidden
  }

  get moving() {
    return this.now < this.start + this.duration
  }

  apply(pose: Posture) {
    const change = this.previous !== this.phase && Number.isFinite(this.time)
    if (change) {
      this.start = Math.max(this.time, this.now - 17)
      this.duration = this.clipping || this.previous === 'sleep' || this.previous === 'dream' ? 190 : 135
    }
    const t = this.moving ? Math.max(0, (this.now - this.start) / this.duration) : 1
    const weight = (1 - t) ** 2 * (1 + 2 * t)
    for (let i = 0; i < axes.length; i++) {
      const axis = axes[i]
      // 眼睛是开合比例。中途又眨眼时，旧偏差不能把新值压到负数或撑过目标。
      const eye = axis === 'leftEye' || axis === 'rightEye'
      if (change) this.delta[i] = eye ? this.last[i] : this.last[i] - pose[axis]
      if (weight) pose[axis] += (eye ? this.delta[i] - pose[axis] : this.delta[i]) * weight
      this.last[i] = pose[axis]
    }
    this.time = this.now
    this.previous = this.phase
  }
}
