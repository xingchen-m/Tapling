import type { MascotPersonality } from '../../shared/model'
import type { MascotLoadout } from '../../shared/types'

export type PuffMove = 'manner' | 'scream' | 'kick'
export type Side = -1 | 1

// 性格影响招牌动作、空闲间隔、尾巴和注视幅度，皮肤不影响脾气。
export const manners = {
  playful: { name: '偷偷摸鱼', english: 'Sneak a cuddle', move: 'snuggle', gap: 13, wag: 4, gaze: 1 },
  lively: { name: '肉垫招呼', english: 'Paw wave', move: 'wave', gap: 9, wag: 5.3, gaze: 1.15 },
  laidBack: { name: '趴下打盹', english: 'Catnap', move: 'doze', gap: 23, wag: 1.8, gaze: 0.65 },
  shy: { name: '藏到鱼后', english: 'Hide and peek', move: 'hide', gap: 18, wag: 2.8, gaze: 0.55 },
} as const

export function temperament(id: MascotPersonality) {
  return id === 'aloof' || id === 'curious' ? manners.playful : manners[id]
}

const durations = {
  snuggle: 3.1, wave: 1.85, hide: 2.9, doze: 3.7,
  scream: 1.65, kick: 2.65, highFive: 0.96, rub: 1.16, smile: 0.72, cool: 1.35,
}

type Move = keyof typeof durations
type Source = 'preview' | 'petting' | 'highFive' | 'idle' | 'burst'
interface Action { move: Move; source: Source; start: number; side: Side }
export interface Beat {
  move?: Move
  side: Side
  progress: number
  heat: number
  sleepy: number
  asleep: boolean
}

export const clamp = (n: number) => Math.max(0, Math.min(1, n))
export function smooth(a: number, b: number, n: number) {
  const t = clamp((n - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// 键鼠、触摸和空闲都使用秒时钟。一次只持有一个动作，不排队补播被抢占的动作。
export class PuffBehavior {
  private look!: MascotLoadout
  private action?: Action
  private lastActivity = 0
  private nextPlay = Infinity
  private lastPlay?: Move
  private lastKey = -Infinity
  private strokes = 0
  private catchBreath = false
  private nextBurst = -Infinity
  private resting = false

  constructor(private readonly preview: boolean) {}

  private delay() {
    return temperament(this.look.personality).gap * (this.look.activityLevel === 'active' ? 0.65 : 1)
  }

  private get quiet() {
    return this.look.activityLevel === 'quiet'
  }

  private get bursts() {
    return !this.quiet && this.look.controls?.burst !== false && this.look.stationMode !== 'companion'
  }

  private get idlePlay() {
    return !this.preview && this.look.autonomous && !this.quiet
  }

  configure(look: MascotLoadout, now: number) {
    const previous = this.look
    this.look = look
    if (!previous || look.stationMode !== previous.stationMode) {
      this.reset(now)
      return
    }
    if (look.personality !== previous.personality || look.activityLevel !== previous.activityLevel ||
      look.autonomous !== previous.autonomous) {
      this.nextPlay = now + this.delay()
      this.lastPlay = undefined
      if (this.action?.source === 'idle') this.action = undefined
    }
    const source = this.action?.source
    if ((source === 'petting' && !look.petting) || (source === 'highFive' && !look.highFive) ||
        (source === 'burst' && !this.bursts)) this.action = undefined
    if (!this.bursts) this.clearBurst()
  }

  private clearBurst() {
    this.strokes = 0
    this.lastKey = -Infinity
    this.catchBreath = false
  }

  reset(now: number) {
    this.clearBurst()
    this.lastPlay = undefined
    this.nextBurst = -Infinity
    this.wake(now)
  }

  // 真实输入即刻归还双爪。按住不累计速打，松手后才允许喘气。
  wake(now: number) {
    this.lastActivity = now
    this.nextPlay = now + this.delay()
    this.action = undefined
    this.resting = false
  }

  input(now: number, freshKey: boolean, repeat = false) {
    this.wake(now)
    if (!freshKey || !this.bursts) {
      if (!repeat) this.clearBurst()
      return
    }
    if (now - this.lastKey > 0.30) this.strokes = 0
    this.lastKey = now
    this.strokes = Math.min(9, this.strokes + 1)
    if (this.strokes >= 8 && now >= this.nextBurst) this.catchBreath = true
  }

  private start(move: Move, source: Source, now: number, side: Side = 1) {
    this.action = { move, source, start: now, side }
    this.nextPlay = now + durations[move] + this.delay()
  }

  play(move: PuffMove | 'rub' | 'smile' | 'highFive', source: 'preview' | 'petting' | 'highFive', now: number, side: Side = 1) {
    if (source !== 'preview' && !this.look[source]) return
    this.wake(now)
    this.clearBurst()
    this.start(move === 'manner' ? temperament(this.look.personality).move : move, source, now, side)
  }

  get moving() { return !!this.action || this.catchBreath }
  idle(now: number) { return Math.max(0, now - this.lastActivity) }

  advanceCheck(now: number, idle: number) {
    this.reset(now)
    this.lastActivity -= idle
    this.nextPlay -= idle
  }

  sample(now: number, held: boolean, still: boolean): Beat {
    if (held) {
      this.lastActivity = now
      this.nextPlay = now + this.delay()
      this.action = undefined
    }
    if (this.action && now - this.action.start >= durations[this.action.move]) this.action = undefined
    const idle = this.idle(now)
    const canSleep = !this.preview && this.look.autonomous
    const sleepy = canSleep ? smooth(45, 90, idle) : 0
    this.resting = sleepy === 1
    if (still || this.resting) {
      this.action = undefined
      this.clearBurst()
    } else if (!held && !this.action) {
      if (this.catchBreath && now - this.lastKey > 0.35) {
        this.clearBurst()
        this.nextBurst = now + 12
        this.start('cool', 'burst', now)
      } else if (this.idlePlay && now >= this.nextPlay && idle < 45) {
        const signature = temperament(this.look.personality).move
        const move = this.lastPlay !== signature ? signature
          : this.look.stationMode === 'companion' && signature !== 'doze' ? 'kick'
          : signature === 'snuggle' ? 'wave' : 'snuggle'
        this.lastPlay = move
        this.start(move, 'idle', now)
      }
    }
    const action = this.action
    return {
      move: action?.move, side: action?.side ?? 1,
      progress: action ? clamp((now - action.start) / durations[action.move]) : 0,
      heat: this.bursts ? clamp((this.strokes - 1) / 7) * (1 - smooth(0.25, 0.50, now - this.lastKey)) : 0,
      sleepy, asleep: this.resting,
    }
  }
}
