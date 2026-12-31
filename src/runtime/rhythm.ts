// Only timing is needed. Never retain key names or sequences.
export class Rhythm {
  private times: number[] = []
  private next = 0
  private started = -Infinity
  private strong = false
  private ignited = -Infinity

  // The stronger flame extends the same expression instead of restarting it.
  effort(now: number) {
    const enter = Math.max(0, Math.min(1, (now - this.ignited) / 185))
    const leave = Math.max(0, Math.min(1, (this.started + 1350 - now) / 440))
    const v = enter * leave
    return v * v * (3 - 2 * v) * (this.strong ? 1 : .78)
  }
  private hits = 0

  reset() {
    this.times.length = 0
    this.started = this.ignited = -Infinity
    this.strong = false
    this.hits = 0
  }

  tap(now: number) {
    if (now >= this.next) this.hits = 0
    while (this.times.length && (now - this.times[0] >= 2000 || this.times.length >= 15)) this.times.shift()
    this.times.push(now)
    if (now >= this.next && this.times.length >= 8 && now - this.times.at(-8)! <= 1100) {
      this.started = now
      this.ignited = now
      this.next = now + 12000
      this.strong = false
      this.hits = 7
    }
    if (now - this.started <= 1350) this.hits++
    if (!this.strong && now - this.started < 1100 && this.times.length >= 15 && now - this.times[0] <= 1600) {
      this.strong = true
      this.started = now
    }
    return this.times.length >= 15
  }

  paint(c: CanvasRenderingContext2D, w: number, h: number, now: number, combo = true, intensity = 1) {
    const t = (now - this.started) / 1350
    if (t < 0 || t >= 1) return
    c.save()
    c.globalAlpha = intensity * Math.min(1, (now - this.ignited) / 150, (1 - t) * 4)
    c.translate(w * 0.845, h * (0.26 - t * 0.065))
    const scale = Math.min(w, h) / 240 * (this.strong ? 1.26 : 1)
    c.scale(scale, scale)
    if (combo) {
      c.font = '800 12px system-ui'
      c.textAlign = 'center'
      c.lineWidth = 3
      c.strokeStyle = '#58384c'
      c.fillStyle = '#fff1a7'
      c.strokeText('×' + this.hits, 0, 32)
      c.fillText('×' + this.hits, 0, 32)
    }
    c.rotate(0.13 * Math.sin(t * 17))
    c.beginPath()
    c.moveTo(0, 10)
    c.bezierCurveTo(-15, 9, -11, -6, -6, -10)
    c.quadraticCurveTo(-6, -5, -3, -4)
    c.quadraticCurveTo(2, -10, 0, -17)
    c.bezierCurveTo(13, -8, 16, 9, 0, 10)
    c.fillStyle = this.strong ? '#ff577c' : '#ff883e'
    c.fill()
    c.lineWidth = 1.8
    c.strokeStyle = '#783e42'
    c.stroke()
    c.beginPath()
    c.ellipse(0, 3, 4.5, 6, 0, 0, Math.PI * 2)
    c.fillStyle = '#fff4a0'
    c.fill()
    if (this.strong) {
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3)
        const r = 15 + t * 16
        c.fillStyle = i % 2 ? '#ffb332' : '#ff7f96'
        c.fillRect(r - 4, -1, 8, 2)
        c.fillRect(r - 1, -4, 2, 8)
      }
    }
    c.restore()
  }
}

export function dayCount(date = new Date()) {
  const [day, count] = (localStorage.getItem('app.dayCount') || '').split('|')
  return day === date.toDateString() && Number.isSafeInteger(+count) ? +count : 0
}

export function tally() {
  const date = new Date()
  localStorage.setItem('app.dayCount', date.toDateString() + '|' + (dayCount(date) + 1))
}

export function restNote(c: CanvasRenderingContext2D, w: number, h: number, text: string) {
  c.save()
  c.translate(w / 2, h * 0.12)
  const s = Math.min(w, h) / 220
  c.scale(s, s)
  c.fillStyle = '#fff6e4'
  c.strokeStyle = '#644245'
  c.lineWidth = 1.5
  c.beginPath()
  c.roundRect(-68, -12, 136, 24, 12)
  c.fill()
  c.stroke()
  c.fillStyle = '#644245'
  c.font = '600 12px system-ui'
  c.textAlign = 'center'
  c.fillText(text, 0, 4, 124)
  c.restore()
}
