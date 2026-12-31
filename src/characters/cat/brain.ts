import { Surprises, type SurpriseFrame } from './actions/surprises'
import { Affection, type TouchPose } from './actions/affection'
import { WorkRhythm, type WorkCue } from './actions/working'
import type { ActivityLevel, Pastime } from '../../shared/types'
import { caps } from '../../engine/input/keys'
import type { MascotHit } from '../../engine/geometry'
import { Computer, type ComputerFrame } from './desktop/controller'
import { isComputer } from './desktop/computer'
import { controlDefaults, type Controls } from '../../storage/controls'
import type { MascotDesk, MascotHat, MascotFace } from '../../shared/model'
import { interactionDefaults, type CatOptions, type PreviewMove } from './options'
import type { MascotPersonality } from '../../shared/model'
import { MascotBehavior } from '../../engine/behavior'
import { rhythmDuration, sampleRhythm } from './actions/rhythm'
import { CatReaction, stillPose, type SignatureFrame } from './actions/signature'
import type { KeyZone, MascotExpression, MascotInputEvent, MouseButton } from '../../shared/types'
import { CatPaws } from './anatomy/paws'

export type { MascotExpression, MascotInputEvent, MouseButton } from '../../shared/types'

export type VfxEvent =
  | { type: 'heart'; x: number; y: number }
  | { type: 'bubble'; x: number; y: number; size: number }
  | { type: 'zzz'; x: number; y: number }

export interface MouseState {
  nx: number
  ny: number
  active: boolean
  buttons: Record<MouseButton, boolean>
}

// 表演只给出意图与进度。真实爪位继续由键鼠驱动，中断时不用恢复旧输入。
export type { Pastime }
export interface PastimeFrame {
  kind: Pastime
  progress: number
  amount: number
  returning?: boolean
}

type DeskActivity =
  | { kind: 'rhythm'; frame: ReturnType<typeof sampleRhythm> }
  | { kind: 'watch'; x: number; y: number; strength: number }

export interface MascotSnapshot extends SignatureFrame {
  reaction?: CatReaction['current']
  idleReaction?: boolean
  computer?: ComputerFrame
  surprise?: SurpriseFrame
  work?: WorkCue
  touch?: TouchPose
  personality: MascotPersonality
  activity: DeskActivity | null
  play: ReturnType<CatPaws['frame']>
  mod: boolean
  pastime?: PastimeFrame
  expression: MascotExpression
  mouse: MouseState
  cps: number
  wpm: number
  comboHeat: number
  strikeId: number
  pianoKey: number
  pressure: number
  discAngle: number
  sweep: number
  idleSeconds: number
  squash: number
  affection: number
  dragging: boolean
  dragVx: number
  dragVy: number
}

const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value))
const typingWindow = 2
const pianoKeys: Record<KeyZone, number> = {
  leftTop: 1,
  leftMid: 3,
  leftBot: 5,
  rightTop: 8,
  rightMid: 10,
  rightBot: 12,
  space: 6,
  enter: 11,
  backspace: 13,
  mod: 0,
}
const deskTiming = {
  curious: { watch: 0.33, decision: 7, durationScale: 1 },
  laidBack: { watch: 0.7, decision: 11, durationScale: 1.45 },
  lively: { watch: 0.21, decision: 5, durationScale: 0.8 },
  shy: { watch: 0.76, decision: 9, durationScale: 1.14 },
  aloof: { watch: 0.54, decision: 13, durationScale: 1.08 },
  playful: { watch: 0.45, decision: 8, durationScale: 0.86 },
}

function initialState(personality: MascotPersonality = 'curious'): MascotSnapshot {
  return {
    ...stillPose,
    idleReaction: false,
    personality,
    activity: null,
    expression: 'normal',
    play: { x: 0, y: 0, left: 1, right: 1, active: false, leftHeld: false, rightHeld: false },
    mod: false,
    mouse: {
      nx: 0,
      ny: 0,
      active: false,
      buttons: { left: false, right: false, middle: false },
    },
    cps: 0,
    wpm: 0,
    comboHeat: 0,
    strikeId: 0,
    pianoKey: -1,
    pressure: 0,
    discAngle: 0,
    sweep: 0,
    idleSeconds: 0,
    squash: 0,
    affection: 0,
    dragging: false,
    dragVx: 0,
    dragVy: 0,
  }
}

function ramp(age: number, from: number, to: number) {
  const t = clamp((age - from) / (to - from))
  return t * t * (3 - 2 * t)
}

interface BrainOptions {
  seed?: number
  now?: () => number
  autonomous?: boolean
}

export class MascotBrain {
  private preferences: CatOptions = interactionDefaults
  private computer?: Computer
  private level: ActivityLevel = 'natural'
  private get pace() {
    return this.level === 'active' ? 0.68 : 1
  }
  private controls = controlDefaults
  private affection = new Affection()
  private surprises = new Surprises()
  private roll = () => this.random()
  private work = new WorkRhythm()
  configure(
    options: CatOptions & {
      activityLevel?: ActivityLevel
      desk?: MascotDesk
      hat?: MascotHat
      face?: MascotFace
      controls?: Controls
    },
  ) {
    this.surprises.configure(options.hat, options.face)
    const controls = options.controls ?? controlDefaults
    if (
      this.controls.keyboard !== controls.keyboard ||
      this.controls.mouse !== controls.mouse ||
      this.controls.game !== controls.game ||
      isComputer(options.desk) !== !!this.computer
    ) {
      this.releaseInput()
    }
    this.controls = controls
    if (isComputer(options.desk)) {
      this.computer ??= new Computer()
      this.computer.configure(controls)
      this.computer.setEffects(this.effectsEnabled && this.motionEnabled)
    } else this.computer = undefined
    const oldLevel = this.level
    this.level = options.activityLevel ?? 'natural'
    const old = this.preferences
    if (oldLevel !== this.level || old.mimic !== options.mimic) this.work = new WorkRhythm()
    this.preferences = options
    if (
      oldLevel !== this.level ||
      old.autonomous !== options.autonomous ||
      old.petting !== options.petting ||
      old.surprises !== options.surprises ||
      old.mimic !== options.mimic ||
      old.peekaboo !== options.peekaboo ||
      old.highFive !== options.highFive
    ) {
      this.interrupt()
      this.reaction.reset()
      this.returning = undefined
      this.affection.reset()
    }
  }
  preview(move: PreviewMove) {
    if (this.disposed || !this.canPerform()) return
    this.wake()
    this.pointer = undefined
    this.returning = undefined
    this.reaction.reset()
    this.affection.reset()
    if (move === 'rhythm') this.routine = { kind: 'rhythm', start: this.time }
    else if (move === 'manner' || move === 'peekaboo' || move === 'highFive')
      this.reaction.trigger(move, this.time)
    else {
      this.returning = undefined
      this.pastime = { kind: move, start: this.time, duration: 5, manual: true }
    }
  }
  private state: MascotSnapshot
  private time: number
  private frameTime: number
  private seed: number
  private disposed = false
  private vfx: VfxEvent[] = []
  private strokes: number[] = []
  private pokes: number[] = []
  private play = new CatPaws()
  private mouseUntil = 0
  private wideUntil = 0
  private dizzyUntil = 0
  private happyUntil = 0
  private nextZzz = 0
  private behavior: MascotBehavior
  private reaction = new CatReaction()
  private motionEnabled = true
  private effectsEnabled = true
  private spin = 0
  setEffectsEnabled(enabled: boolean) {
    this.computer?.setEffects(enabled && this.motionEnabled)
    this.effectsEnabled = enabled
    if (!enabled) this.vfx.length = 0
  }
  private strike(key: number) {
    const s = this.state
    s.strikeId++
    s.pianoKey = key
    s.pressure = 1
    this.spin = Math.min(15, this.spin + 1.5 + s.comboHeat * 2)
  }
  private nextDecision: number
  private nextPastime = 15
  private previous?: Pastime
  private pastime?: { kind: Pastime; start: number; duration: number; manual?: boolean }
  private returning?: { frame: PastimeFrame; start: number }
  private writing = false
  private routine?: { kind: 'rhythm'; start: number }
  private pointer?: { x: number; y: number; since: number; until: number }

  // dt 和 now 均以秒计。默认仅按帧推进，可注入单调时钟补偿暂停绘制的时间。
  constructor(private readonly options: BrainOptions = {}) {
    this.state = initialState()
    this.frameTime = this.time = options.now?.() ?? 0
    this.seed = options.seed ?? 1
    this.behavior = new MascotBehavior(this.state.personality, options.seed)
    this.nextDecision = this.time + 7
  }

  private random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 0x100000000
  }

  private interrupt(writing = false) {
    this.surprises.stop()
    if (this.pastime && this.state.pastime) {
      this.returning = { frame: this.state.pastime, start: this.time }
      if (writing && this.preferences.mimic) this.wideUntil = this.time + 0.38
    }
    this.pastime = undefined
    this.nextPastime = this.state.idleSeconds + 15 * this.pace
    if (this.routine) this.behavior.interrupt(this.time)
    this.routine = undefined
    this.writing = writing
    const gap = deskTiming[this.state.personality].decision
    this.nextDecision = this.time + this.pace * (writing ? gap * 0.32 : gap)
  }

  private wake(writing = false) {
    if (this.options.now) this.advanceTo(this.options.now())
    if (this.state.idleSeconds >= 45 && !this.staysAwake()) this.wideUntil = this.time + 0.35
    this.state.idleSeconds = 0
    this.interrupt(writing)
    this.nextZzz = 0
  }

  setPersonality(personality: MascotPersonality) {
    if (this.disposed || personality === this.state.personality) return
    if (this.options.now) this.advanceTo(this.options.now())
    this.interrupt()
    this.behavior.setPersonality(personality)
    this.reaction.reset()
    this.state.personality = personality
    this.happyUntil = 0
    this.pointer = undefined
  }

  setMotionEnabled(enabled: boolean) {
    if (this.disposed || this.motionEnabled === enabled) return
    if (this.options.now) this.advanceTo(this.options.now())
    this.computer?.setEffects(enabled && this.effectsEnabled)
    this.motionEnabled = enabled
    if (!enabled) this.reaction.reset()
    this.pointer = undefined
    this.interrupt()
  }

  setPointer(x: number, y: number, active: boolean) {
    if (this.disposed || !this.motionEnabled) return
    if (!active) {
      if (this.pointer) this.pointer.until = Math.min(this.pointer.until, this.time)
      return
    }
    this.wake()
    this.reaction.stopIdle()
    const previous = this.pointer && this.pointer.until > this.time ? this.pointer : undefined
    const since = previous?.since ?? this.time
    this.pointer = { x: clamp(x, -1), y: clamp(y, -1), since, until: this.time + 2.4 }
  }

  playRhythm(elapsed = 0) {
    if (this.disposed || !Number.isFinite(elapsed) || elapsed < 0 || elapsed >= rhythmDuration) return false
    if (this.options.now) this.advanceTo(this.options.now())
    if (
      !this.canPerform() ||
      this.routine ||
      this.pastime ||
      this.state.mouse.active ||
      (this.pointer && this.pointer.until > this.time) ||
      this.play.active
    )
      return false
    this.wake()
    this.pointer = undefined
    // 只临时接管画面，不改变真实爪位、键盘状态、连击统计和下一次输入用哪只爪子。
    this.routine = { kind: 'rhythm', start: this.time - elapsed }
    return true
  }

  private holding() {
    const {
      mod,
      mouse: { buttons },
    } = this.state
    return mod || this.play.hasHeldKeys || buttons.left || buttons.right || buttons.middle
  }

  private canPerform() {
    return this.motionEnabled && !this.state.dragging && !this.holding()
  }

  private samplePastime(available: boolean): PastimeFrame | undefined {
    if (!this.motionEnabled) {
      this.returning = undefined
      return
    }
    if (this.returning) {
      const { frame, start } = this.returning
      const amount = frame.amount * (1 - ramp(this.time - start, 0, 0.28)) ** 3
      if (amount > 0) return { ...frame, amount, returning: true }
      this.returning = undefined
    }
    const s = this.state
    if (!available || this.routine || this.pointer) return
    if (
      !this.pastime?.manual &&
      (!this.preferences.autonomous ||
        this.level === 'quiet' ||
        !this.preferences.mimic ||
        !this.options.autonomous)
    )
      return
    // 让正在表演的性格动作自然收尾，避免道具和挥爪同时接管前肢。
    if (!this.pastime && (s.gesture || s.cat.hide || s.cat.left || s.cat.right)) return
    if (!this.pastime && s.idleSeconds >= this.nextPastime && s.idleSeconds < 41) {
      const choices: Pastime[] = ['draw', 'read', 'drink', 'play', 'snack', 'game']
      const favorite: Record<MascotPersonality, Pastime> = {
        playful: 'play',
        lively: 'play',
        curious: 'draw',
        laidBack: 'drink',
        shy: 'read',
        aloof: 'read',
      }
      choices.push(favorite[s.personality])
      const pool = choices.filter((kind) => kind !== this.previous)
      const kind = this.previous ? pool[Math.floor(this.random() * pool.length)] : favorite[s.personality]
      const duration = Math.min(
        45 - s.idleSeconds,
        (kind === 'drink' ? 4 : 8) * deskTiming[s.personality].durationScale,
      )
      this.pastime = { kind, start: this.time, duration }
      this.previous = kind
      this.nextPastime = s.idleSeconds + duration + deskTiming[s.personality].decision * 1.6 * this.pace
      this.nextDecision = this.time + duration + 2
    }
    if (!this.pastime) return
    const { kind, start, duration } = this.pastime
    const age = this.time - start
    if (age >= duration) {
      this.pastime = undefined
      return
    }
    return { kind, progress: age / duration, amount: ramp(age, 0, 0.45) * ramp(duration - age, 0, 0.45) }
  }

  private deskActivity(): DeskActivity | null {
    const s = this.state
    const timing = deskTiming[s.personality]
    if (this.preferences.follow && this.pointer) {
      const { x, y, since, until } = this.pointer
      // 视线先到，身体再跟上。光标离开时只回正，不续演被打断的动作。
      const age = Math.min(until, this.time) - since
      const rise = clamp((age - (s.personality === 'aloof' ? 0.24 : 0.1)) / timing.watch)
      const fade = clamp(1 - (this.time - until) / 0.35)
      if (fade > 0) return { kind: 'watch', x, y, strength: rise * fade }
      this.pointer = undefined
    }
    if (
      this.preferences.autonomous &&
      this.level !== 'quiet' &&
      this.options.autonomous &&
      !this.routine &&
      this.time >= this.nextDecision &&
      s.idleSeconds < 41 &&
      !this.reaction.current
    ) {
      const kind = this.behavior.choose(this.time, { manner: this.writing ? 3 : 1.35, idle: 1 })
      this.writing = false
      this.nextDecision = this.time + this.pace * timing.decision * (0.88 + 0.3 * this.random())
      if (kind === 'manner' && this.reaction.idle(this.time, s.personality, this.preferences.peekaboo))
        this.behavior.start(kind, this.time)
      else if (kind === 'idle') this.behavior.start(kind, this.time)
    }
    if (!this.routine) return null
    const { kind, start } = this.routine
    const elapsed = this.time - start
    if (elapsed < rhythmDuration) return { kind, frame: sampleRhythm(elapsed) }
    this.routine = undefined
    return null
  }

  private staysAwake() {
    // 高冷在工位保持清醒。
    return !this.preferences.autonomous || (this.options.autonomous && this.state.personality === 'aloof')
  }

  private expression(): MascotExpression {
    const { comboHeat, idleSeconds } = this.state
    if (this.time < this.wideUntil) return 'wide'
    if (this.time < this.dizzyUntil) return 'dizzy'
    if (this.time < this.happyUntil) return 'happy'
    if (idleSeconds >= 45 && !this.staysAwake()) return idleSeconds >= 90 ? 'sleep' : 'drowsy'
    if (comboHeat >= 0.65) return 'focus'
    return 'normal'
  }

  tapPlay(x: number, device?: MascotHit['device']) {
    if (this.disposed) return
    if (this.computer && device !== undefined) {
      if (typeof device === 'number') {
        const zone = caps[device].zone
        this.onInput({ type: 'keyDown', zone, capX: device })
        this.onInput({ type: 'keyUp', zone, capX: device })
      } else {
        this.onInput({ type: 'mouseDown', button: device })
        this.onInput({ type: 'mouseUp', button: device })
      }
      return
    }
    if (this.holding() || this.state.dragging) return
    this.reaction.reset()
    this.affection.reset()
    this.pointer = undefined
    this.wake()
    this.strike(Math.floor(clamp((x + 1) * 7, 0, 13)))
    if (this.preferences.highFive) this.reaction.trigger('highFive', this.time, x > 0.04)
    this.play.strike(Math.abs(x - 0.04) < 0.16 ? 'both' : x < 0.04 ? 'left' : 'right')
  }

  releaseInput() {
    this.play = new CatPaws()
    this.state.mod = false
    this.state.mouse.buttons = { left: false, middle: false, right: false }
    this.strokes.length = 0
    this.work = new WorkRhythm()
    this.state.work = undefined
    this.state.comboHeat = this.state.pressure = this.spin = 0
    this.state.mouse.active = false
    this.state.mouse.nx = this.state.mouse.ny = this.mouseUntil = 0
    if (this.computer) {
      this.computer = new Computer()
      this.computer.configure(this.controls)
      this.computer.setEffects(this.motionEnabled && this.effectsEnabled)
    }
  }

  onInput(event: MascotInputEvent) {
    if (this.disposed) return false
    const key = event.type === 'keyDown' || event.type === 'keyUp' || event.type === 'mod'
    if (key ? !this.controls.keyboard : !this.controls.mouse) return false
    if (event.type === 'mouseMove' && (!this.controls.movement || this.pointer)) return false
    if (event.type === 'wheel' && !this.controls.scroll) return false
    if (event.type !== 'mouseUp' && event.type !== 'keyUp') {
      this.affection.reset()
      this.reaction.reset()
      this.happyUntil = this.dizzyUntil = this.state.squash = 0
    }
    this.pointer = undefined
    this.wake(key)
    this.computer?.input(event, this.time)
    const s = this.state
    const { mouse } = s
    switch (event.type) {
      case 'keyDown':
        this.play.key(event.zone, event.capX, event.repeat)
        if (!event.repeat && event.zone !== 'mod') {
          if (this.preferences.mimic && this.level !== 'quiet') this.work.strike(this.time, event.zone)
          const gap = this.time - (this.strokes.at(-1) ?? -Infinity)
          this.strokes.push(this.time)
          s.comboHeat = clamp(s.comboHeat + (gap < 0.35 ? 0.17 : 0.04))
          this.strike(pianoKeys[event.zone])
        }
        return true
      case 'keyUp':
        this.play.release(event.zone, event.capX)
        if (!event.zone) s.mod = false
        return true
      case 'mod':
        s.mod = event.active
        return true
      case 'mouseMove':
      case 'mouseDown':
        mouse.nx = clamp(event.nx ?? mouse.nx, -1)
        mouse.ny = clamp(event.ny ?? mouse.ny, -1)
        if (event.type === 'mouseDown') {
          this.strike(event.button === 'left' ? 3 : event.button === 'right' ? 10 : 6)
          this.play.strike(event.button === 'middle' ? 'both' : event.button)
          mouse.buttons[event.button] = true
        }
        break
      case 'mouseUp':
        mouse.buttons[event.button] = false
        break
      case 'wheel':
        if (event.dy) this.play.strike(event.dy > 0 ? 'right' : 'left')
        break
    }
    this.mouseUntil = this.time + 0.9
    mouse.active = true
    return true
  }

  poke(nx: number, ny: number): void {
    if (this.disposed || this.state.dragging || this.holding()) return
    this.reaction.reset()
    this.affection.reset()
    this.wake()

    this.state.squash = 1
    if (this.effectsEnabled && this.motionEnabled)
      this.vfx.push({ type: 'bubble', x: clamp(nx, -1), y: clamp(ny, -1), size: 0.06 + this.random() * 0.04 })
    this.pokes = this.pokes.filter((t) => this.time - t <= 2)
    this.pokes.push(this.time)
    if (this.pokes.length >= 4) {
      this.dizzyUntil = this.time + 2.2
      this.pokes = []
    }
  }

  pet(intensity: number, part: MascotHit['part'] = 'forehead', x = 0): void {
    if (!this.preferences.petting || this.disposed || this.holding() || this.state.dragging) return
    this.wake()

    this.state.affection = clamp(this.state.affection + clamp(intensity) * 0.35)
    this.reaction.reset()
    this.pointer = undefined
    const count = this.affection.touch(this.time, part, x)
    if (part === 'nose') this.wideUntil = this.time + 0.45
    else if (this.state.personality !== 'aloof') this.happyUntil = this.time + (count >= 3 ? 1.1 : 0.8)
    if (this.effectsEnabled && this.motionEnabled)
      this.vfx.push({ type: 'heart', x: this.random() * 0.4 - 0.2, y: -0.58 })
  }

  setDragging(active: boolean, vx = 0, vy = 0): void {
    if (this.disposed) return
    this.wake()
    this.pointer = undefined
    if (active) {
      this.reaction.reset()
      this.affection.reset()
    }
    this.state.dragging = active
    this.state.dragVx = active ? clamp(vx, -1) : 0
    this.state.dragVy = active ? clamp(vy, -1) : 0
  }

  private advanceTo(time: number) {
    const dt = time - this.time
    if (dt <= 0) return
    this.time = time
    // 计时器挂起时不补播闲玩。先处理时间跳变，随后到达的新输入仍能正常起算。
    if (this.options.autonomous && dt > 3) {
      this.pointer = undefined
      this.interrupt()
      this.returning = undefined
      this.nextPastime = this.state.idleSeconds + dt + 15 * this.pace
    }
    const s = this.state
    if (s.squash) s.squash *= Math.exp(-10 * dt)
    if (!s.dragging && !this.holding()) s.idleSeconds += dt
    if (s.affection) s.affection *= Math.exp(-0.3 * dt)
    if (s.comboHeat) s.comboHeat *= Math.exp(-0.85 * dt)
    if (this.spin > 0.001) {
      const next = this.spin * Math.exp(-3 * dt)
      const step = (this.spin - next) / 3
      s.discAngle = (s.discAngle + step) % (Math.PI * 2)
      s.sweep = (s.sweep + step * 0.37) % 1
      s.pressure *= Math.exp(-10 * dt)
      this.spin = next
    } else s.pressure = 0

    const { mouse } = s
    this.computer?.advance(time, dt)
    mouse.active = this.time < this.mouseUntil
    if (this.pointer && this.time >= this.pointer.until + 0.35) this.pointer = undefined
    this.play.advance(
      dt,
      mouse,
      !this.preferences.follow
        ? { x: 0, y: 0 }
        : this.pointer && this.pointer.until > this.time
          ? this.pointer
          : undefined,
    )
  }

  update(dt: number, performing = false): MascotSnapshot {
    this.advance(dt, performing)
    return this.snapshot()
  }

  advance(dt: number, performing = false) {
    const s = this.state
    const { mouse } = s
    if (!this.disposed) {
      // 输入可能已推进到两帧之间，dt 仍以上次绘制为起点，避免重复计时。
      this.advanceTo(Math.max(this.frameTime + dt, this.options.now?.() ?? this.time))
      this.frameTime = this.time
      while (this.strokes.length && this.time - this.strokes[0] >= typingWindow) this.strokes.shift()
      s.cps = this.strokes.length / typingWindow
      s.wpm = s.cps * 12
      // 用户短按后留出落掌和回弹时间，自主行为不得抢走这几帧。
      const available = this.canPerform()
      s.touch =
        available && this.preferences.petting ? this.affection.sample(this.time, s.personality) : undefined
      const idle = available && !s.touch && !this.play.active && !mouse.active
      // 给已开始的日常表演留出收尾时间。用户输入和手动预览仍可随时接管。
      const free = idle && !performing && !this.reaction.current && s.idleSeconds < 45
      if (
        !free ||
        this.level === 'quiet' ||
        !this.effectsEnabled ||
        !this.options.autonomous ||
        !this.preferences.surprises ||
        !this.preferences.autonomous ||
        this.routine ||
        this.pointer ||
        this.pastime ||
        this.returning
      ) {
        this.surprises.stop()
        s.surprise = undefined
      } else if (this.surprises.playing || (!s.gesture && !s.cat.left && !s.cat.right && !s.cat.hide)) {
        s.surprise = this.surprises.sample(this.time, s.idleSeconds, s.personality, this.roll)
      }
      if (s.idleSeconds >= 45 && !this.pastime?.manual) this.pastime = undefined
      s.pastime = this.samplePastime((free || !!this.pastime?.manual) && !s.surprise)
      s.expression = this.pastime ? 'focus' : this.expression()
      s.activity =
        idle && !s.surprise && !this.pastime && (!performing || this.pointer || this.routine)
          ? this.deskActivity()
          : null
      this.reaction.update(
        s,
        s.personality,
        this.time,
        available &&
          !s.touch &&
          !s.surprise &&
          !this.routine &&
          !this.pastime &&
          s.expression !== 'sleep' &&
          s.expression !== 'dizzy',
        idle &&
          this.preferences.peekaboo &&
          this.time >= this.happyUntil &&
          !!this.pointer &&
          this.pointer.until > this.time &&
          Math.hypot(this.pointer.x, this.pointer.y + 0.18) < 0.9,
      )
      s.reaction = this.reaction.current
      s.idleReaction = this.reaction.autonomous
      if (s.surprise) {
        const { kind, weight, beat } = s.surprise
        if (kind === 'peek') s.cat = { hide: 0.81 * weight, left: 0, right: 0, sway: beat * 0.63 }
        if (kind === 'dance') s.expression = 'happy'
        if (kind === 'pillow') s.expression = 'drowsy'
      }
      if (s.touch?.cuddle && !s.cat.hide && !s.gesture) {
        const hug = s.touch.cuddle
        s.cat = { ...s.cat, left: hug, right: hug * 0.93, sway: s.touch.lean * 3 }
      }
      s.work =
        s.idleSeconds < 45 &&
        !s.surprise &&
        this.level !== 'quiet' &&
        !s.touch &&
        !s.reaction &&
        !mouse.active &&
        available &&
        this.preferences.mimic &&
        !s.pastime &&
        !s.gesture &&
        !s.activity &&
        !this.pointer
          ? this.work.sample(this.time, s.idleSeconds, this.nextPastime - s.idleSeconds)
          : undefined
      // 恢复绘制时只发当前的气泡，避免把休眠期间积压的特效一次画出。
      if (s.expression === 'sleep' && this.time >= this.nextZzz) {
        if (this.effectsEnabled && this.motionEnabled)
          this.vfx.push({ type: 'zzz', x: 0.25 + this.random() * 0.1, y: -0.55 })
        this.nextZzz = this.time + 2
      }
    }
  }

  get active() {
    const { gesture, cat, pastime, activity, mouse, comboHeat } = this.state
    return (
      this.play.active ||
      !!this.state.surprise ||
      !!this.state.work ||
      !!this.state.touch ||
      !!gesture ||
      cat.hide > 0 ||
      cat.left > 0 ||
      cat.right > 0 ||
      !!pastime ||
      !!activity ||
      mouse.active ||
      comboHeat > 0.2
    )
  }

  get idleSeconds() {
    return this.state.idleSeconds
  }

  snapshot(): MascotSnapshot {
    const s = this.state
    const { mouse } = s
    // 渲染器可保留上一帧做拖影，后续输入不能改写已经交付的快照。
    return {
      ...s,
      computer: this.computer?.frame(this.time),
      play: this.play.frame(mouse),
      mouse: { ...mouse, buttons: { ...mouse.buttons } },
    }
  }

  drainVfx(): VfxEvent[] {
    const events = this.vfx
    if (events.length) this.vfx = []
    return events
  }

  reset(): void {
    this.reaction.reset()
    this.play = new CatPaws()
    this.state = initialState(this.state.personality)
    this.releaseInput()
    this.frameTime = this.time = this.options.now?.() ?? 0
    this.routine = this.pointer = undefined
    this.previous = this.pastime = this.returning = undefined
    this.nextPastime = 15 * this.pace
    this.writing = false
    this.nextDecision = this.time + 7
    this.behavior = new MascotBehavior(this.state.personality, this.options.seed)
    this.affection.reset()
    this.surprises.stop()
    this.work = new WorkRhythm()
    this.seed = this.options.seed ?? 1
    this.spin = 0
    this.strokes = []
    this.pokes = []
    this.vfx = []
    this.mouseUntil = this.wideUntil = this.dizzyUntil = this.happyUntil = this.nextZzz = 0
  }

  dispose(): void {
    this.reset()
    this.disposed = true
  }
}

export function tapMascot(brain: Pick<MascotBrain, 'pet' | 'tapPlay' | 'poke'>, hit: MascotHit): void {
  if (hit.zone === 'head') brain.pet(0.95, hit.part, hit.nx)
  else if (hit.zone === 'play') brain.tapPlay(hit.nx, hit.device)
  else if (hit.zone === 'body') brain.poke(hit.nx, hit.ny)
}
