import type { Point, KeyZone } from '../../../shared/types'
import type { MascotSnapshot } from '../brain'
import { HeldKeys } from '../actions/contacts'

type Side = 'left' | 'right'

const limit = (n: number) => Math.max(0, Math.min(1, n))

const contactTime = 0.04
const liftTime = 0.04

class PawStroke {
  // 负值表示正在抬爪，归零时触底。高速连击最多预留下一拍，停手后不补播。
  age = 1
  private released = 1
  private pending = false

  strike() {
    if (this.age < 0) return
    if (this.age < contactTime) {
      this.pending = true
      return
    }
    this.age = Math.min(0, this.released - liftTime)
    this.released = 0
  }

  advance(dt: number, held: boolean) {
    this.age = Math.min(1, this.age + dt)
    if (this.pending && this.age >= contactTime) {
      this.age -= contactTime + liftTime
      this.pending = false
    }
    this.released = held ? 0 : Math.min(this.released + dt, Math.max(0, this.age - contactTime))
  }
}

// 按键与鼠标分别保持按压状态，短促点按也要让落掌可见。
export class CatPaws {
  private aim = { x: 0, y: 0 }
  private left = new PawStroke()
  private right = new PawStroke()
  readonly keys = new HeldKeys()

  get hasHeldKeys() {
    return this.keys.size > 0
  }

  key(zone: KeyZone, capX: number | undefined, repeat = false, single = false) {
    const side = this.keys.press(zone, capX, repeat, single)
    if (side) this.strike(side)
  }

  release(zone?: KeyZone, capX?: number) {
    this.keys.release(zone, capX)
  }

  strike(hand: Side | 'both') {
    if (hand !== 'right') this.left.strike()
    if (hand !== 'left') this.right.strike()
  }

  advance(dt: number, mouse: MascotSnapshot['mouse'], pointer?: Point) {
    // 切换应用时可能丢失抬键事件。
    this.keys.advance(dt)
    const follow = 1 - Math.exp(-dt * 14)
    // 直接互动时，使用本地指针，离开后再平滑回到全局输入。
    this.aim.x += ((pointer?.x ?? (mouse.active ? mouse.nx : 0)) - this.aim.x) * follow
    this.aim.y += ((pointer?.y ?? (mouse.active ? mouse.ny : 0)) - this.aim.y) * follow
    const { leftHeld, rightHeld } = this.keys.held(mouse)
    this.left.advance(dt, leftHeld)
    this.right.advance(dt, rightHeld)
  }

  get active() {
    return Math.min(this.left.age, this.right.age) < 0.36
  }

  frame(mouse: MascotSnapshot['mouse']) {
    return {
      ...this.aim,
      left: this.left.age,
      right: this.right.age,
      ...this.keys.held(mouse),
      active: this.active,
    }
  }
}

function stroke(age: number, held: boolean, beat: number) {
  if (age < 0) return { press: 0, rebound: 0, flash: false }
  const press = held || age < contactTime ? 1 : beat
  const rebound = age >= 0.3 ? 0 : Math.sin(Math.PI * limit((age - 0.085) / 0.215))
  return { press, rebound: held ? 0 : rebound, flash: age < 0.09 || beat > 0.6 }
}

export function playPose(snap: MascotSnapshot, reduced: boolean) {
  const play = snap.play
  const rhythm = snap.activity?.kind === 'rhythm' ? snap.activity.frame : undefined
  const left = stroke(play.left, play.leftHeld, rhythm?.left ?? 0)
  const right = stroke(play.right, play.rightHeld, rhythm?.right ?? 0)
  const impact = Math.max(left.press, right.press)
  const spring = Math.max(left.rebound, right.rebound)
  const side = right.press - left.press
  const motion = reduced ? 0 : 1
  return {
    left,
    right,
    impact,
    pianoKey: snap.pianoKey,
    leftKey: snap.leftKey,
    rightKey: snap.rightKey,
    pressure: snap.pressure,
    discAngle: reduced ? 0 : snap.discAngle,
    wave: reduced ? 0 : Math.min(1, snap.comboHeat * 1.1 + snap.pressure * 0.3),
    sweep: snap.sweep,
    spring,
    side,
    motion,
    x: play.x,
    y: play.y,
  }
}

export type PlayPose = NonNullable<ReturnType<typeof playPose>>
