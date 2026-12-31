import { MascotBrain } from '../../src/characters/cat/brain'
import { MascotVfx } from '../../src/characters/cat/effects'
import { renderMascotScene } from '../../src/characters/cat/renderer'
import { catSkins, type CatSkin } from '../../src/characters/cat/skins'
import { capIndex, caps } from '../../src/engine/input/keys'
import { controlDefaults } from '../../src/storage/controls'
import { interactionDefaults } from '../../src/characters/cat/options'
import { momentPose, Moments } from '../../src/characters/cat/actions/moments'
import { ActionDirector } from '../../src/characters/cat/actions/director'
import type { MascotInputEvent, MascotLoadout } from '../../src/shared/types'
import type { Card } from './catalog'

const skins: Readonly<Record<string, CatSkin>> = catSkins

export function key(code: string, down: boolean): MascotInputEvent | undefined {
  const capX = capIndex(code)
  if (capX === undefined) return
  return { type: down ? 'keyDown' : 'keyUp', zone: caps[capX].zone, capX }
}

// 同步录入生产版的输入事件。仅当前页面内演示具体键名，不访问用户的桌宠设置。
export class Scene {
  private readonly brain = new MascotBrain({ autonomous: false, seed: 17 })
  private readonly effects = new MascotVfx()
  private readonly ctx: CanvasRenderingContext2D
  private age = 0
  private interrupted = false
  private readonly director: ActionDirector
  private readonly outfit: MascotLoadout
  constructor(canvas: HTMLCanvasElement, readonly card: Card, mirror: boolean) {
    this.ctx = canvas.getContext('2d')!
    const controls = { ...controlDefaults, letters: true, travel: 100, right: mirror }
    this.outfit = { ...interactionDefaults, ...card.look, controls, ink: 'classic', effects: 'full',
      character: 'cat', personality: card.personality ?? 'playful',
      vfxTheme: card.vfxTheme ?? skins[card.look.skin]?.vfxTheme }
    this.brain.configure(this.outfit)
    this.brain.setPersonality(this.outfit.personality)
    // 把日常彩蛋的开始时刻固定在 0，表情、冲突与过渡仍交给正式的动作调度器。
    const moments = new Moments()
    const { moment, duration = 5 } = card
    if (moment) moments.frame = (ms, _idle, _asleep, busy) => {
      const t = ms / (1000 * duration)
      if (!busy && !this.interrupted && t < 1) return momentPose(moment, t)
    }
    this.director = new ActionDirector(moments)
    if (card.move) this.brain.preview(card.move)
  }
  input(event?: MascotInputEvent) {
    if (!event) return
    if (event.type === 'keyDown' || event.type === 'mouseDown') this.interrupted = true
    if (this.brain.onInput(event)) this.director.input(event, this.age * 1000, this.outfit)
  }
  release() {
    this.brain.releaseInput()
    this.director.reset()
    this.effects.clear()
  }
  draw(dt: number, skipPaint = false) {
    this.age += dt
    const snap = this.brain.update(dt)
    const vfx = this.effects
    const emitted = this.brain.drainVfx()
    if (emitted.length) vfx.ingest(emitted, 'full')
    if (vfx.hasActive()) vfx.update(dt)
    vfx.react(snap, this.outfit, false)
    const ms = this.age * 1000
    const dreaming = this.card.moment === 'dream' && !this.interrupted && this.age < this.card.duration!
    const frame = dreaming ? { ...snap, expression: 'sleep' as const } : snap
    this.director.resolve(frame, ms, this.outfit, false, false, true)
    if (skipPaint) return
    const { head, moment, transition, effort } = this.director
    const { width, height } = this.ctx.canvas
    const hit = renderMascotScene(this.ctx, width, height, frame, vfx, {
      time: this.age, blink: 1, dark: false, outfit: this.outfit, follow: true,
      head, moment, transition, effort,
    })
    this.director.paint(this.ctx, width, height, ms, true)
    return hit
  }
  dispose() {
    this.brain.dispose()
    this.effects.clear()
  }
}
