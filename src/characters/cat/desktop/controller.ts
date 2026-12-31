import { caps, zoneCap } from '../../../engine/input/keys'
import type { MascotInputEvent, MouseButton } from '../../../shared/types'
import { controlDefaults, type Controls } from '../../../storage/controls'
import { keyboardFor } from './computer'
import { KeyReach } from './reach'

type Stamp = Readonly<{ index: number; at: number; label: string }>
const buttonIndex = { left: 0, middle: 1, right: 2 }
const blank: Stamp = Object.freeze({ index: -1, at: -Infinity, label: '' })
// 分区代表键与同名实体键可同时按下。例如游戏模式的空格和普通分区输入。
const slots = caps.length * 2
export const holdTimeout = 8

// 事件只推进有界状态。快照仅保留仍有反馈的键，渲染器不消费事件队列。
export class Computer {
  private readonly reach?: KeyReach
  private held = -1
  private holds = new Uint8Array(slots)
  private touched = new Float64Array(slots).fill(-Infinity)
  private lifted = new Float64Array(slots).fill(-Infinity)
  private lit = new Set<number>()
  private stamps = new Array<Stamp>(4).fill(blank)
  private cursor = 0
  private last = zoneCap('rightMid')
  private lastTime = -Infinity
  private flashTime = -Infinity
  private sparkTime = -Infinity
  private ringTime = -Infinity
  private targetX = 0
  private targetY = 0
  private moved = -Infinity
  private positioned = false
  private x = 0
  private y = 0
  private wheel = 0
  private scrolled = -Infinity
  private buttons = 0
  private clicked = [-Infinity, -Infinity, -Infinity]
  private lastButton: MouseButton = 'left'
  private settings = controlDefaults
  private effects = true

  constructor(readonly full = false) {
    if (full) this.reach = new KeyReach()
  }

  cancelReach() {
    this.reach?.clear()
  }

  reaching(now: number) {
    return this.reach?.moving(now) ?? false
  }

  // 按压顺序只有一份。组合键松开后，身体和按键手同时回到仍按住的最后一键。
  private select(slot: number, now: number) {
    this.held = slot
    if (!this.reach) return
    if (slot < 0) this.reach.lift(now)
    else this.reach.select(slot < caps.length ? keyboardFor(this.settings.right).keys[slot] : undefined, now)
  }

  private restore(now: number) {
    let slot = -1
    for (const i of this.lit) if (this.holds[i]) slot = i
    this.select(slot, now)
  }

  configure(options: Controls) {
    if (this.settings.right !== options.right || !options.keyboard) this.cancelReach()
    if (this.settings.game !== options.game || this.settings.letters !== options.letters || !options.keyboard) this.clearKeyboardEffects()
    else if (!options.bubbles || options.capSpeed !== this.settings.capSpeed) this.clearStamps()
    if (!options.ripple) this.flashTime = -Infinity
    if (!options.sparks) this.sparkTime = -Infinity
    if (!options.mouse || !options.ring) this.ringTime = -Infinity
    if (!options.mouse || !options.scroll) this.wheel = 0
    if (!options.movement) {
      this.targetX = this.targetY = this.x = this.y = 0
      this.positioned = false
    }
    this.settings = options
  }
  private clearStamps() {
    this.stamps.fill(blank)
  }
  private clearKeyboardEffects() {
    this.clearStamps()
    this.flashTime = this.sparkTime = -Infinity
  }
  setEffects(enabled: boolean) {
    if (!enabled) {
      this.clearKeyboardEffects()
      this.ringTime = -Infinity
    }
    this.effects = enabled
  }
  input(e: MascotInputEvent, now: number) {
    switch (e.type) {
      case 'keyUp':
      case 'keyDown': {
        if (!e.zone) {
          this.held = -1
          this.cancelReach()
          this.holds.fill(0)
          this.lit.clear()
          this.lastTime = -Infinity
          this.clearKeyboardEffects()
          break
        }
        const index = e.capX ?? zoneCap(e.zone)
        if (!caps[index]) break
        const slot = e.capX === undefined ? index + caps.length : index
        if (e.type === 'keyUp') {
          if (this.holds[slot] && !--this.holds[slot]) {
            this.lifted[slot] = now
            if (slot === this.held) this.restore(now)
          }
          break
        }
        if (!e.repeat || !this.holds[slot]) {
          this.holds[slot] = e.capX === undefined ? Math.min(255, this.holds[slot] + 1) : 1
          // 按下的先后次序决定落爪。自动重复只能续期，不能挤走另一只仍按住的键。
          this.lit.delete(slot)
          this.lit.add(slot)
          this.select(slot, now)
        }
        this.touched[slot] = now
        if (e.repeat) break
        this.last = index
        this.lastTime = now
        if (this.effects && this.settings.ripple) this.flashTime = now
        if (this.effects && this.settings.sparks) this.sparkTime = now
        if (this.effects && this.settings.bubbles) {
          // 每次落键生成一次不可变记录，历史快照共享记录且不受后续按键影响。
          this.stamps[this.cursor++ % this.stamps.length] = Object.freeze({
            index, at: now, label: e.capX === undefined ? '•' : caps[index].label,
          })
        }
        break
      }
      case 'mod': {
        // macOS 每次 flagsChanged 都上报组合状态。多键同时按住只续期，不能累加按压。
        const slot = zoneCap('mod') + caps.length
        if (e.active && this.holds[slot]) this.touched[slot] = now
        else if (e.active || this.holds[slot]) this.input({ type: e.active ? 'keyDown' : 'keyUp', zone: 'mod' }, now)
        break
      }
      case 'mouseMove':
        this.targetX = Math.min(1, Math.max(-1, e.nx))
        this.targetY = Math.min(1, Math.max(-1, e.ny))
        // 试玩区域有绝对位置，系统通道只有相对位移。不要让停住的试玩鼠标自行回中。
        this.positioned = !!e.positioned
        if (this.positioned) {
          this.x = this.targetX
          this.y = this.targetY
        }
        this.moved = now
        break
      case 'mouseDown':
        this.lastButton = e.button
        this.buttons |= 1 << buttonIndex[e.button]
        this.clicked[buttonIndex[e.button]] = now
        if (this.effects && this.settings.ring) this.ringTime = now
        break
      case 'mouseUp':
        this.buttons &= ~(1 << buttonIndex[e.button])
        break
      case 'wheel':
        if (this.settings.scroll && e.dy) {
          this.wheel = (this.wheel + Math.sign(e.dy) * 0.33) % 1
          this.scrolled = now
        }
        break
    }
  }

  advance(now: number, dt: number) {
    if (!this.positioned && now - this.moved > 0.45 && !this.buttons) this.targetX = this.targetY = 0
    const follow = 1 - Math.exp(-dt * (now - this.moved > 0.45 ? 6 : 21))
    this.x += (this.targetX - this.x) * follow
    this.y += (this.targetY - this.y) * follow
    if (now - this.scrolled > 0.32) this.wheel = 0
    for (const i of this.lit) {
      if (now - this.touched[i] > holdTimeout) this.holds[i] = 0
      if (!this.holds[i] && now - this.touched[i] > 0.22 && now - this.lifted[i] > 0.13) this.lit.delete(i)
    }
    if (this.held >= 0 && !this.holds[this.held]) this.restore(now)
  }
  frame(now: number) {
    const lit: { index: number; pressure: number; exact: boolean }[] = []
    let contact = this.held % caps.length
    let leftContact = -1, rightContact = -1, leftTap = -1, rightTap = -1
    for (const slot of this.lit) {
      const index = slot % caps.length
      const pressure = this.holds[slot]
        ? 1
        : Math.max(0, Math.min(1, 1 - (now - Math.max(this.touched[slot] + 0.075, this.lifted[slot])) * 9))
      // 双爪键盘左右独立回退。短按保底不应遮住同侧仍按住的键。
      const held = !!this.holds[slot]
      if (held || now - this.touched[slot] < 0.075) {
        const cap = caps[index]
        if (cap.x < 7 || cap.zone === 'space') {
          if (held) leftContact = index
          else leftTap = index
        }
        if (cap.x >= 7 || cap.zone === 'space') {
          if (held) rightContact = index
          else rightTap = index
        }
      }
      if (pressure) lit.push({ index, pressure, exact: slot < caps.length })
    }
    // 同一帧内按下再松开也应能看见拍击。松开组合键则立即退回未松开的那个键。
    if (contact < 0 && now - this.lastTime < 0.075) contact = this.last
    const stamps: Stamp[] = []
    for (let n = 1; n <= this.stamps.length; n++) {
      const stamp = this.stamps[(this.cursor + this.stamps.length - n) % this.stamps.length]
      if (now - stamp.at < 72 / this.settings.capSpeed) stamps.push(stamp)
    }
    let pressed = this.buttons
    for (let i = 0; i < 3; i++) if (now - this.clicked[i] < 0.085) pressed |= 1 << i
    return {
      now,
      lit,
      stamps,
      contact,
      leftContact: leftContact < 0 ? leftTap : leftContact,
      rightContact: rightContact < 0 ? rightTap : rightContact,
      reach: this.reach?.frame(now),
      last: this.last,
      keyAge: now - this.lastTime,
      flashAge: now - this.flashTime,
      sparkAge: now - this.sparkTime,
      x: (this.x * this.settings.travel) / 100,
      y: (this.y * this.settings.travel) / 100,
      pressed,
      wheel: this.wheel,
      clickAge: now - this.ringTime,
      button: this.lastButton,
      settings: this.settings,
    }
  }
}
export type ComputerFrame = ReturnType<Computer['frame']>
