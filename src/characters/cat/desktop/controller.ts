import { caps, zoneCap } from '../../../engine/input/keys'
import type { MascotInputEvent, MouseButton } from '../../../shared/types'
import { controlDefaults, type Controls } from '../../../storage/controls'

type Stamp = { index: number; at: number; label: string }
const buttonIndex = { left: 0, middle: 1, right: 2 }
const blank = (): Stamp => ({ index: -1, at: -Infinity, label: '' })

// 事件只推进有界状态。快照仅保留仍有反馈的键，渲染器不消费事件队列。
export class Computer {
  private exact = new Uint8Array(caps.length)
  private holds = new Uint8Array(caps.length)
  private touched = new Float64Array(caps.length).fill(-Infinity)
  private lifted = new Float64Array(caps.length).fill(-Infinity)
  private lit = new Set<number>()
  private stamps = Array.from({ length: 4 }, blank)
  private cursor = 0
  private last = zoneCap('rightMid')
  private lastTime = -Infinity
  private flashTime = -Infinity
  private ringTime = -Infinity
  private targetX = 0
  private targetY = 0
  private moved = -Infinity
  private x = 0
  private y = 0
  private wheel = 0
  private buttons = 0
  private clicked = [-Infinity, -Infinity, -Infinity]
  private lastButton: MouseButton = 'left'
  private settings = controlDefaults
  private effects = true

  configure(options: Controls) {
    if (this.settings.game !== options.game || this.settings.letters !== options.letters || !options.keyboard) this.clearEffects()
    else if (!options.bubbles) this.clearStamps()
    this.settings = options
  }
  private clearStamps() {
    for (const stamp of this.stamps) stamp.at = -Infinity
  }
  private clearEffects() {
    this.clearStamps()
    this.flashTime = this.ringTime = -Infinity
  }
  setEffects(enabled: boolean) {
    if (!enabled) this.clearEffects()
    this.effects = enabled
  }
  input(e: MascotInputEvent, now: number) {
    switch (e.type) {
      case 'keyUp':
      case 'keyDown': {
        if (!e.zone) {
          this.holds.fill(0)
          this.lit.clear()
          this.lastTime = -Infinity
          this.clearEffects()
          break
        }
        const index = e.capX ?? zoneCap(e.zone)
        if (!caps[index]) break
        if (e.type === 'keyUp') {
          if (this.holds[index] && !--this.holds[index]) this.lifted[index] = now
          break
        }
        if (!e.repeat || !this.holds[index]) {
          this.holds[index] = e.capX === undefined ? Math.min(255, this.holds[index] + 1) : 1
        }
        this.exact[index] = Number(e.capX !== undefined)
        this.touched[index] = now
        this.lit.add(index)
        if (e.repeat) break
        this.last = index
        this.lastTime = now
        if (this.effects) this.flashTime = now
        if (this.effects && this.settings.bubbles) {
          const stamp = this.stamps[this.cursor++ % this.stamps.length]
          stamp.index = index
          stamp.label = e.capX === undefined ? '•' : caps[index].label
          stamp.at = now
        }
        break
      }
      case 'mod': {
        const index = zoneCap('mod')
        if (!e.active || !this.holds[index])
          this.input({ type: e.active ? 'keyDown' : 'keyUp', zone: 'mod' }, now)
        break
      }
      case 'mouseMove':
        this.targetX = Math.min(1, Math.max(-1, e.nx))
        this.targetY = Math.min(1, Math.max(-1, e.ny))
        this.moved = now
        break
      case 'mouseDown':
        this.lastButton = e.button
        this.buttons |= 1 << buttonIndex[e.button]
        this.clicked[buttonIndex[e.button]] = now
        if (this.effects) this.ringTime = now
        break
      case 'mouseUp':
        this.buttons &= ~(1 << buttonIndex[e.button])
        break
      case 'wheel':
        this.wheel = (this.wheel + Math.sign(e.dy) * 0.33) % 1
        break
    }
  }

  advance(now: number, dt: number) {
    if (now - this.moved > 0.45 && !this.buttons) this.targetX = this.targetY = 0
    const follow = 1 - Math.exp(-dt * (now - this.moved > 0.45 ? 6 : 21))
    this.x += (this.targetX - this.x) * follow
    this.y += (this.targetY - this.y) * follow
    for (const i of this.lit) {
      if (now - this.touched[i] > 8) this.holds[i] = 0
      if (!this.holds[i] && now - this.touched[i] > 0.22 && now - this.lifted[i] > 0.13) this.lit.delete(i)
    }
  }
  frame(now: number) {
    const lit: { index: number; pressure: number; exact: boolean }[] = []
    for (const index of this.lit) {
      const pressure = this.holds[index]
        ? 1
        : Math.max(0, Math.min(1, 1 - (now - Math.max(this.touched[index] + 0.075, this.lifted[index])) * 9))
      if (pressure) lit.push({ index, pressure, exact: !!this.exact[index] })
    }
    const stamps: Stamp[] = []
    for (let n = 1; n <= this.stamps.length; n++) {
      const stamp = this.stamps[(this.cursor + this.stamps.length - n) % this.stamps.length]
      if (now - stamp.at < 72 / this.settings.capSpeed) stamps.push({ ...stamp })
    }
    let pressed = this.buttons
    for (let i = 0; i < 3; i++) if (now - this.clicked[i] < 0.085) pressed |= 1 << i
    return {
      now,
      lit,
      stamps,
      last: this.last,
      keyAge: now - this.lastTime,
      flashAge: now - this.flashTime,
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
