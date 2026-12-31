import { drawCatHead, drawCatFace } from '../../src/characters/cat/anatomy/head'
import { deskArms, paintDeskArms } from '../../src/characters/cat/anatomy/arms'
import { catSkins } from '../../src/characters/cat/skins'
import { getPalette } from '../../src/engine/render/palette'
import { renderMascotScene } from '../../src/characters/cat/renderer'
import { MascotVfx } from '../../src/characters/cat/effects'
import { momentPose } from '../../src/characters/cat/actions/moments'
import { caps } from '../../src/engine/input/keys'
import { drawDesk, drawFeedback, mouse, target, type Mode } from './stations'
import { Replay, fps, type Stroke } from './playback'

type Ctx = CanvasRenderingContext2D
export type Skin = keyof typeof catSkins
const ease = (x: number) => {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

// A short burst lifts the wrist only. A longer pause lets the pads turn towards us.
class Wrist {
  y = .336
  press = 0
  lift = 1
  private rest = 60
  constructor(public x: number) {}

  step(tick: number, stroke: Stroke, mode: Mode, side: number) {
    const age = tick - stroke.tick
    const held = stroke.held.size > 0
    this.rest = held || age < (stroke.fast ? 2 : 4) ? 0 : this.rest + 1
    const key = target(mode, stroke.last)
    const home = side * (mode === 'compact' ? .51 : .45)
    const aim = key && caps[stroke.last].zone === 'space' && mode === 'dual' ? side * .2 : key?.x
    const min = mode === 'dual' ? .19 : .205
    const x = aim == null ? home : side * Math.max(min, Math.min(.88, side * aim))
    const strength = 1 - ease((this.rest - 6) / 15)
    const pad = ease((this.rest - (stroke.fast ? 18 : 9)) / 14)
    this.lift = pad < this.lift ? Math.max(pad, this.lift - .34) : pad
    const press = 1 - ease(this.rest / (stroke.fast ? 1 : 4))
    this.press = lerp(this.press, press, .72)
    const rebound = Math.sin(Math.min(1, this.rest / 9) * Math.PI)
    const y = (key?.y ?? .5) - .104
    const height = lerp(.338, y, strength) - (1-this.press)*.07 - .054*rebound
      - (stroke.fast && age < 3 ? .068 * ease(age / 2) : 0)
    this.x = lerp(this.x, lerp(home, x, strength), held || age < 4 ? .61 : .33)
    this.y = lerp(this.y, height, .66)
  }

  get paw() {
    return { x: this.x, y: this.y, press: this.press, keyboard: true }
  }
}

export class Comparison extends Replay {
  private compact = new Wrist(.51)
  private leftPaw = new Wrist(-.45)
  private rightPaw = new Wrist(.45)
  private vfx = new MascotVfx()

  override advance(scripted: boolean) {
    super.advance(scripted)
    this.compact.step(this.tick, this.single, 'compact', 1)
    this.leftPaw.step(this.tick, this.left, 'dual', -1)
    this.rightPaw.step(this.tick, this.right, 'dual', 1)
  }

  paint([a,b,c]: Ctx[], skin: Skin, fx: boolean) {
    const time = this.tick / fps
    const blink = 1 - .94 * Math.max(0, 1 - Math.abs((time % 3.75) - 2.52) / .09)
    const hello = this.wave ? momentPose('hello', this.wave) : undefined
    // A takes the unmodified product path, including its original mouse and last-key mapping.
    renderMascotScene(a, 260, 220, this.snap, this.vfx, {
      time, blink, dark: false, moment: this.tick < this.stopped ? hello : undefined,
      outfit: { skin, desk: 'computer', face: 'none', hat: 'none', cape: 'none',
        scarf: 'none', effects: fx ? 'full' : 'off', ink: 'classic' },
    })
    const wave = (hello?.reach ?? 0) * (1 - ease((this.tick - this.stopped) / 4))
    this.draw(b, 'compact', skin, fx, blink, wave)
    this.draw(c, 'dual', skin, fx, blink, wave)
  }

  private draw(c: Ctx, mode: Mode, id: Skin, fx: boolean, blink: number, wave: number) {
    const time = this.tick / fps
    const f = this.snap.computer!
    const skin = catSkins[id]
    const mini = mode === 'compact'
    const m = mouse(f)
    const right = mini ? this.compact : this.rightPaw
    const left = this.leftPaw
    const paws = {
      left: mini ? { x: m.x, y: m.y - .103 + (f.pressed ? .026 : 0), press: f.pressed ? 1 : 0 } : left.paw,
      right: right.paw,
    }
    const press = Math.max(paws.left.press, paws.right.press)
    const focus = this.snap.comboHeat
    const sway = wave * Math.sin(15 * this.wave)
    const weight = (right.press - paws.left.press) * .018
    const bounce = .009 * Math.sin(time * 2.4)
    const body = new DOMMatrix().translate(weight, .008 + .024 * press + .018 * focus)
      .rotate(weight * 64 + sway * 3).scale(1 + .012 * press, 1 - .024 * press)
    const look = mini && this.snap.mouse.active ? f.x : (target(mode, f.last)?.x ?? 0) * (1-ease(f.keyAge))
    const gaze = { lookX: look, lookY: .28 + .4 * focus, leftEye: 1, rightEye: 1, hide: 0 }
    const posture = { ...this.snap.cat, left: mini ? 0 : left.lift, right: Math.max(right.lift, wave), sway }
    const greeting = wave > 0 ? {
      ...momentPose('hello', this.wave),
      reach: lerp(wave, 1, right.lift),
      x: lerp(.535, .62, wave) + .11 * sway,
      y: lerp(.081, -.114, wave),
    } : undefined

    c.save()
    c.clearRect(0, 0, 260, 220)
    c.translate(130, 220 * .54)
    c.scale(101.2, 101.2)
    c.save()
    c.transform(body.a, body.b, body.c, body.d, body.e, body.f)
    drawCatHead(c, bounce, false, false, skin)
    c.translate(0, bounce)
    drawCatFace(c, gaze, wave > .6 ? 'happy' : this.snap.expression, blink, false, time, false, skin, 'none')
    c.restore()
    const front = drawDesk(c, mode, f, fx)
    const arms = deskArms(paws, body, bounce, posture, false, greeting)
    // Separate the turn from the lift. Hide pads before landing, reveal them late on the way up.
    for (const arm of [arms.left, arms.right]) arm.lift = ease((arm.lift - .42) / .48)
    paintDeskArms(c, arms, getPalette(false), 101.2, front, skin, body.translate(0, bounce), undefined, true)
    if (fx) drawFeedback(c, mode, f)
    c.restore()
  }
}
