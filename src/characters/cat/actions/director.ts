import type { MascotInputEvent, MascotLoadout } from '../../../shared/types'
import type { MascotSnapshot } from '../brain'
import { PostureTransition } from './transition'
import { Moments, type Moment } from './moments'
import { strokeWindowMs } from './working'

type Action = 'drag' | 'input' | 'interact' | 'work' | 'surprise' | 'idle' | 'drowsy' | 'sleep' | 'rest'

// 每个窗口有独立的时间线。采样器只提供候选姿势，绘制前统一决定哪些可以同帧出现。
export class ActionDirector {
  readonly transition = new PostureTransition()
  readonly head = { tilt: 0, glance: 0, lift: 0, blink: 0 }
  action: Action = 'rest'
  moment?: Moment
  effort = 0
  private intensity = 1
  private lastStroke = -Infinity

  constructor(private readonly moments = new Moments()) {}

  get moving() {
    return this.moments.moving || this.transition.moving
  }

  reset() {
    this.transition.reset()
    this.moments.reset()
    this.moment = undefined
    this.effort = 0
    this.lastStroke = -Infinity
    this.action = 'rest'
  }

  input(event: MascotInputEvent, now: number, loadout: MascotLoadout, offset = 0) {
    if (event.type === 'keyUp' || (event.type === 'mod' && !event.active)) {
      // 降帧时按下到松开之间可能没有 resolve。短按仍保留复制等提示。
      if ((event.type === 'keyUp' && !event.zone) || now + offset - this.lastStroke >= strokeWindowMs)
        this.moments.cancelPause()
      return
    }
    if (event.type !== 'keyDown' || event.repeat || event.zone === 'mod') {
      this.moments.cancelPause()
      return
    }
    this.moments.interrupt()
    const controls = loadout.controls
    if (loadout.stationMode === 'companion' || loadout.activityLevel === 'quiet' || !controls?.keyboard || !(controls.typing || controls.burst))
      return
    this.lastStroke = now + offset
    this.moments.key(
      this.lastStroke,
      controls.typing && event.zone === 'backspace',
      controls.typing && !!event.copier,
      controls.burst,
    )
  }

  resolve(
    s: MascotSnapshot,
    now: number,
    loadout: MascotLoadout,
    blocked: boolean,
    reduced: boolean,
    preview: boolean,
    offset = 0,
  ) {
    const controls = loadout.controls
    this.intensity = loadout.effects === 'subtle' ? 0.5 : 1
    const enabled = !reduced && loadout.effects !== 'off' && loadout.activityLevel !== 'quiet'
    const dragging = blocked || s.dragging
    // 按住时 active 会在 360ms 后结束，不能拿回弹动画代替真实按压状态。
    const held = s.mod || s.play.leftHeld || s.play.rightHeld
    const touching = !!s.touch
    const direct = !!(
      s.reaction ||
      s.squash > 0.03 ||
      s.expression === 'dizzy' ||
      s.cat.hide ||
      s.cat.left ||
      s.cat.right ||
      s.activity?.kind === 'watch'
    )
    const input = held || s.mouse.active || (s.play.active && !s.reaction)
    const idle = !!(s.gesture || s.activity || (s.pastime && !s.pastime.returning))
    const occupied = dragging || direct || idle || !!s.surprise
    const busy = occupied || input || touching
    if (occupied || !enabled) this.moments.reset()
    // 只有脸在被轻抚时，取消即将启动的表演，保留用户打字累积的节奏与连击。
    else if (touching || (held && !s.play.active)) this.moments.cancelPause()
    else if (input) this.moments.interrupt()
    this.moment =
      enabled && controls && (controls.typing || controls.moments || controls.burst)
        ? this.moments.frame(
            now + offset,
            s.idleSeconds,
            s.expression === 'sleep',
            busy,
            preview || !loadout.autonomous,
            controls.moments,
          )
        : undefined
    if (controls?.burst) this.intensity *= this.moments.flame(now + offset)
    this.effort =
      enabled && controls?.burst && !occupied && !this.moment
        ? this.moments.rhythm.effort(now + offset) * this.intensity
        : 0
    // 纠错升级为问号时交叉淡化，同一部位不叠加两次旋转。
    const m = this.moment
    const correcting = m?.kind === 'question' && (s.work?.glance ?? 0) < 0
    const work = !touching && !occupied && !reduced && (!m || correcting) ? s.work : undefined
    const weight = (1 - (m?.amount ?? 0)) * (1 - this.effort)
    this.head.tilt = (work?.tilt ?? 0) * weight + (m?.tilt ?? 0)
    this.head.glance = (work?.glance ?? 0) * weight - (m?.kind === 'question' ? m.amount * 0.75 : 0)
    this.head.lift = (work?.lift ?? 0) * weight - (m?.nod ?? 0)
    // 睡脸由肖像层直接画闭眼，过渡层也要记住闭合程度，醒来才会逐渐睁眼。
    this.head.blink = s.expression === 'sleep' ? 1 : (work?.blink ?? 0) * weight + (m?.blink ?? 0)
    if (dragging) this.action = 'drag'
    else if (input) this.action = 'input'
    else if (s.surprise) this.action = 'surprise'
    else if (s.idleReaction) this.action = 'idle'
    else if (direct || touching) this.action = 'interact'
    else if (s.expression === 'sleep') this.action = 'sleep'
    else if (idle || this.moment?.kind === 'hello' || this.moment?.kind === 'yawn') this.action = 'idle'
    else if (s.work || this.moment || this.effort) this.action = 'work'
    else this.action = s.expression === 'drowsy' ? 'drowsy' : 'rest'

    const phase =
      this.moment?.kind ??
      s.reaction ??
      s.surprise?.kind ??
      (s.pastime && !s.pastime.returning ? s.pastime.kind : undefined) ??
      (s.touch && !input ? 'touch' : this.action)
    this.transition.begin(phase, now, s.cat.hide > 0, reduced || s.dragging)
  }

  paint(ctx: CanvasRenderingContext2D, width: number, height: number, now: number, combo: boolean) {
    if (this.effort > 0) this.moments.rhythm.paint(ctx, width, height, now, combo, this.intensity)
  }
}
