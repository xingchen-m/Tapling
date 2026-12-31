import { MascotBrain, type MascotSnapshot } from '../../src/characters/cat/brain'
import { interactionDefaults } from '../../src/characters/cat/options'
import { capIndex, caps } from '../../src/engine/input/keys'
import type { MascotInputEvent } from '../../src/shared/types'

// One input clock for all three canvases. A seek replays input only, never an approximate pose.
export const fps = 60
export const scenes = ['轻拍与翻掌', '远键交替', '高速连打', '拖动中敲键', '挥手被打断']
export const length = 180
export const duration = scenes.length * length

type Cue = MascotInputEvent | { type: 'wave' }
export function key(code: string, down: boolean): MascotInputEvent | undefined {
  const index = capIndex(code)
  if (index === undefined) return
  return { type: down ? 'keyDown' : 'keyUp', capX: index, zone: caps[index].zone }
}

function sequence() {
  const events = new Map<number, Cue[]>()
  const add = (tick: number, cue: Cue) => {
    if (!events.has(tick)) events.set(tick, [])
    events.get(tick)!.push(cue)
  }
  function hit(scene: number, tick: number, code: string, hold = 5) {
    const at = scene * length + tick
    if (code.length === 1) code = 'Key' + code
    add(at, key(code, true)!)
    add(at + hold, key(code, false)!)
  }
  hit(0, 26, 'A')
  hit(0, 67, 'L')
  hit(0, 110, 'Space', 14)
  ;['Escape', 'Backspace', 'Z', 'ArrowRight', 'Q', 'Enter'].forEach((code, i) => hit(1, 12 + i * 24, code))
  Array.from('FJDKSLAGHRUTYVNMCIEOFJDKSLAGHR').forEach((code, i) => hit(2, 8 + i * 4, code, 3))
  hit(2, 132, 'Space', 6)
  for (let i = 0; i < 149; i++) {
    const a = i / 148 * 2 * Math.PI
    add(3 * length + i, { type: 'mouseMove', nx: Math.sin(a * 2), ny: Math.sin(a) })
  }
  add(3 * length + 20, { type: 'mouseDown', button: 'left' })
  hit(3, 34, 'W', 66)
  hit(3, 48, 'D', 8)
  hit(3, 70, 'D', 8)
  hit(3, 92, 'Space')
  add(3 * length + 109, { type: 'mouseUp', button: 'left' })
  add(3 * length + 124, { type: 'mouseDown', button: 'right' })
  add(3 * length + 134, { type: 'mouseUp', button: 'right' })
  add(4 * length + 10, { type: 'wave' })
  hit(4, 79, 'A', 12)
  hit(4, 105, 'K')
  hit(4, 121, 'D')
  return events
}
const track = sequence()

export class Stroke {
  last = -1
  tick = -Infinity
  fast = false
  held = new Set<number>()
  hit(index: number, tick: number) {
    this.held.add(index)
    this.fast = tick - this.tick < 14
    this.last = index
    this.tick = tick
  }
  release(index: number) {
    this.held.delete(index)
    if (this.last === index && this.held.size) this.last = [...this.held].at(-1)!
  }
}

export class Replay {
  private brain = new MascotBrain({ autonomous: false, seed: 12 })
  single = new Stroke()
  left = new Stroke()
  right = new Stroke()
  tick = 0
  greeting = -Infinity
  stopped = -Infinity
  snap: MascotSnapshot

  constructor() {
    this.brain.setPersonality('playful')
    this.brain.configure({ ...interactionDefaults, desk: 'computer', autonomous: false })
    this.snap = this.brain.update(0)
  }
  send(e: Cue) {
    if (e.type === 'wave') {
      if (!this.single.held.size) {
        this.greeting = this.tick
        this.stopped = Infinity
      }
      return
    }
    this.brain.onInput(e)
    if (e.type !== 'keyDown' && e.type !== 'keyUp') return
    const i = e.capX
    if (i === undefined) return
    const cap = caps[i]
    const down = e.type === 'keyDown'
    if (down && this.stopped === Infinity) this.stopped = this.tick
    const strike = (p: Stroke) => down ? p.hit(i, this.tick) : p.release(i)
    strike(this.single)
    // The key legends face the cat, so A is on the viewer's right.
    if (cap.x >= 7 || cap.zone === 'space') strike(this.left)
    if (cap.x < 7 || cap.zone === 'space') strike(this.right)
  }
  advance(scripted: boolean) {
    this.tick++
    if (scripted) track.get(this.tick)?.forEach(e => this.send(e))
    this.snap = this.brain.update(1 / fps)
  }
  seek(tick: number) {
    while (this.tick < tick) this.advance(true)
  }
  get wave() {
    const t = (Math.min(this.tick, this.stopped) - this.greeting) / 120
    return t > 0 && t < 1 ? t : 0
  }
}
