import { Rhythm } from '../../../runtime/rhythm'

type Kind = 'wipe' | 'question' | 'printer' | 'yawn' | 'hello' | 'dream'
const duration = { wipe: 1880, question: 1450, printer: 2140, yawn: 2780, hello: 2020, dream: 3950 }
const cooldown = { wipe: 75000, question: 120000, printer: 180000, yawn: 2700000, hello: 0, dream: 240000 }
const ease = (v: number) => {
  const x = Math.max(0, Math.min(1, v))
  return x * x * (3 - 2 * x)
}

export function momentPose(kind: Kind, t: number, fade = 1) {
  const pulse = (a: number, b: number, c: number, d: number) =>
    ease((t - a) / (b - a)) * ease((d - t) / (d - c)) * fade
  const amount = pulse(0, .22, .72, 1)
  const lift = pulse(.025, .39, .605, .975)
  const sweep = ease((t - .37) / .25)
  const wave = Math.sin((t - .3) * 5 * Math.PI)
  const wipe = kind === 'wipe'
  const yawn = kind === 'yawn'
  const hello = kind === 'hello'
  const reach = wipe || yawn || hello ? lift : 0
  return {
    kind, t, amount, reach,
    x: wipe ? .15 + .29 * sweep : yawn ? .255 + .025 * wave : .59 + .08 * wave,
    y: wipe ? -.17 - .038 * Math.sin(Math.PI * sweep) : yawn ? -.03 + .026 * wave : -.08,
    tilt: amount * (wipe ? .095 - .16 * sweep : yawn ? -.1 : hello ? .07 : kind === 'question' ? -.21 : 0),
    nod: wipe ? .055 * pulse(.13, .46, .61, .95) - .024 * pulse(0, .11, .14, .34)
      : yawn ? -.052 * amount : hello ? -.035 * amount : 0,
    blink: wipe || yawn ? pulse(.13, .33, .65, .89) : 0,
    mouth: yawn ? pulse(.07, .38, .51, .74) : 0,
  }
}
export type Moment = ReturnType<typeof momentPose>

export class Moments {
  constructor(private readonly calendar = {
    now: () => new Date(),
    lastGreeting: () => localStorage.getItem('app.greeted'),
    greet: (day: string) => localStorage.setItem('app.greeted', day),
  }) {}
  private active?: { kind: Kind; start: number; end?: number }
  private ready: Partial<Record<Kind, number>> = {}
  private next = 0
  readonly rhythm = new Rhythm()
  private erases: number[] = []
  private hot = -Infinity
  private last = -Infinity
  private pending?: Kind
  private day = ''
  private checkDay = 0

  get moving() { return !!this.active }

  // 新输入必须在本帧拿回爪子。保留冷却时间，打断后不补播之前的动作。
  interrupt() {
    this.active = undefined
  }

  reset() {
    this.rhythm.reset()
    this.cancelPause()
  }

  cancelPause() {
    this.active = this.pending = undefined
    this.hot = this.last = -Infinity
    this.erases.length = 0
  }

  // 停手即将抬爪时提前收住火苗。正常连击和冷却中的短暂停顿保持原节奏。
  flame(now: number) {
    if (this.hot === -Infinity || this.last - this.hot >= 2400 || now < this.next || now < (this.ready.wipe ?? 0)) return 1
    return 1 - ease((now - this.last - 360) / 270)
  }

  key(now: number, erase: boolean, printer: boolean, burst = true) {
    if (this.active) this.active.end ??= now
    if (now - this.last > 1600) this.pending = undefined
    this.last = now
    if (burst && this.rhythm.tap(now)) this.hot = now
    if (!erase) this.erases.length = 0
    else {
      while (this.erases.length && (now - this.erases[0] >= 1500 || this.erases.length >= 6)) this.erases.shift()
      this.erases.push(now)
    }
    if (!erase && this.pending === 'question') this.pending = undefined
    if (printer) this.pending = 'printer'
    else if (this.erases.length === 6) this.pending = 'question'
  }

  frame(now: number, idle: number, asleep: boolean, busy: boolean, preview: boolean, daily = true) {
    if (this.active) {
      const a = this.active
      if (busy || (a.kind === 'dream' && !asleep)) a.end ??= now
      const t = (now - a.start) / duration[a.kind]
      const fade = a.end === undefined ? 1 : 1 - ease((now - a.end) / 175)
      if (t < 1 && fade > 0) return momentPose(a.kind, t, fade)
      this.active = undefined
    }
    if (busy || now < this.next) return
    const pause = now - this.last
    let kind: Kind | undefined
    if (daily && pause > 270 && pause < 1600 && this.pending) kind = this.pending
    else if (pause > 630 && pause < 2100 && this.last - this.hot < 2400) kind = 'wipe'
    else if (daily && !preview && now > this.checkDay) {
      this.checkDay = now + 1000
      const date = this.calendar.now()
      const day = date.toDateString()
      if (!this.day) this.day = this.calendar.lastGreeting() || '-'
      if (asleep && idle > 115) kind = 'dream'
      else if (!asleep && this.day !== day && idle < 12 && pause > 1800) {
        kind = 'hello'
        this.calendar.greet(day)
        this.day = day
      } else if ((date.getHours() >= 23 || date.getHours() < 5) && idle > 25 && idle < 42) kind = 'yawn'
    }
    if (pause >= 1600) this.pending = undefined
    if (!kind || now < (this.ready[kind] ?? 0)) return
    this.reset()
    this.ready[kind] = now + cooldown[kind]
    this.next = now + (kind === 'hello' ? 4500 : 22000)
    this.active = { kind, start: now }
    return momentPose(kind, 0)
  }
}
