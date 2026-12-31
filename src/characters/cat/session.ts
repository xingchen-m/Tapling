import type { PreviewMove } from './options'
import { createBlinkState, stepBlink } from '../../engine/animation/frameLoop'
import type { DeskHitTest, MascotHit } from '../../engine/geometry'
import { PettingGesture } from '../../engine/input/petting'
import type { MascotLoadout } from '../../shared/types'
import type { CharacterSession, SessionContext } from '../contract'
import { Moments } from './actions/moments'
import { ActionDirector } from './actions/director'
import { MascotBrain, tapMascot } from './brain'
import { MascotVfx } from './effects'
import { renderMascotScene } from './renderer'

export function createSession({ now: clock, preview, checking }: SessionContext): CharacterSession<PreviewMove> {
  let greeted = ''
  const moments = new Moments(checking ? {
    now: () => new Date(2026, 0, 1, 23, 30),
    lastGreeting: () => greeted,
    greet: day => { greeted = day },
  } : undefined)
  const director = new ActionDirector(moments)
  const brain = new MascotBrain({ now: () => clock() / 1000, autonomous: !preview && !checking })
  const vfx = new MascotVfx()
  const blinkState = createBlinkState()
  const petting = new PettingGesture()
  let hitTest: DeskHitTest | undefined
  // 指针样式和摸头/按压使用同一帧同一点的结果，避免重复做路径命中。
  let lastHit: MascotHit | undefined
  let hitX = 0, hitY = 0
  function locate(x: number, y: number) {
    if (!hitTest) return
    if (!lastHit || hitX !== x || hitY !== y) {
      hitX = x
      hitY = y
      lastHit = hitTest(x, y)
    }
    return lastHit
  }
  let loadout: MascotLoadout
  let motion = true
  let stageWidth = 1
  let stageHeight = 1
  let lookX = 0
  let lookY = 0
  let lastDraw = 0
  let testClock = 0
  let testIdle = 0

  return {
    get active() {
      // 睡眠气泡随呼吸更新，避免单个粒子让整个工位切到 60 帧。
      return brain.active || director.moving ||
        (brain.idleSeconds < 90 && loadout.effects !== 'off' && vfx.hasActive())
    },
    get idleSeconds() { return brain.idleSeconds },
    configure(next) {
      const stationChanged = loadout?.stationMode !== next.stationMode || loadout?.desk !== next.desk
      if (stationChanged) {
        // 同种玩法换桌时也要丢弃上一张键盘仍按住的键。
        if (loadout && loadout.stationMode === next.stationMode) brain.releaseInput()
        brain.drainVfx()
        hitTest = undefined
        petting.reset()
      }
      if (
        next.activityLevel !== loadout?.activityLevel ||
        next.autonomous !== loadout?.autonomous ||
        next.controls?.typing !== loadout?.controls?.typing ||
        next.controls?.moments !== loadout?.controls?.moments ||
        next.controls?.burst !== loadout?.controls?.burst ||
        next.controls?.keyboard !== loadout?.controls?.keyboard ||
        stationChanged ||
        next.effects === 'off'
      ) director.reset()
      if (stationChanged || loadout?.effects !== next.effects || loadout?.vfxTheme !== next.vfxTheme) vfx.clear()
      loadout = next
      brain.setEffectsEnabled(next.effects !== 'off')
      brain.configure(next)
      brain.setPersonality(next.personality)
    },
    motion(enabled, pressed) {
      if (!enabled) {
        director.reset()
        vfx.clear()
      } else if (!motion) brain.drainVfx()
      motion = enabled
      brain.setMotionEnabled(enabled, pressed)
    },
    preview(move) { brain.preview(move) },
    input(event) {
      const sleeping = brain.idleSeconds >= 90
      if (!brain.onInput(event)) return false
      if (motion && loadout.effects !== 'off') director.input(event, clock(), loadout, testClock)
      if (sleeping) vfx.clear()
      return true
    },
    releaseInput() {
      brain.releaseInput()
      director.reset()
      vfx.clear()
    },
    hit(x, y) { return (locate(x, y)?.zone ?? 'none') !== 'none' },
    press(x, y) {
      const hit = locate(x, y)
      moments.reset()
      petting.reset()
      if (hit) return () => tapMascot(brain, hit)
    },
    hover(event) {
      if (!event) {
        brain.setPointer(0, 0, false)
        petting.reset()
        return
      }
      const { offsetX: x, offsetY: y, clientX, timeStamp } = event
      lookX = Math.tanh((x / stageWidth - 0.5) * 4)
      lookY = Math.tanh((y / stageHeight - 0.5) * 4)
      brain.setPointer(lookX, lookY, true)
      const hit = locate(x, y)
      if (hit?.zone !== 'head') petting.reset()
      else if (petting.move(clientX, timeStamp)) brain.pet(0.85, 'forehead', hit.nx)
    },
    drag(active, vx, vy) { brain.setDragging(active, vx, vy) },
    advanceCheck(idle) {
      testClock += 300000
      testIdle = idle
      director.reset()
    },
    draw({ ctx, width, height, now, dark, reduced, pressed, dragging, hovered, prepareHits }) {
      stageWidth = width
      stageHeight = height
      const snap = brain.update(0, moments.moving)
      const maxStep = snap.idleSeconds >= 90 ? 0.2 : 0.06
      const dt = lastDraw ? Math.min(maxStep, Math.max(0, now - lastDraw) / 1000) : 1 / 60
      lastDraw = now
      const blink = stepBlink(blinkState, dt)
      const emitted = brain.drainVfx()
      if (!reduced && loadout.effects !== 'off' && emitted.length) vfx.ingest(emitted, loadout.effects)
      if (vfx.hasActive()) vfx.update(dt)
      vfx.react(snap, loadout, reduced)
      const scene = testIdle ? { ...snap, idleSeconds: testIdle,
        expression: testIdle > 115 ? 'sleep' as const : snap.expression } : snap
      director.resolve(scene, now, loadout, dragging || pressed, reduced, preview || (checking && !testClock), testClock)
      lastHit = undefined
      hitTest = renderMascotScene(ctx, width, height, scene, vfx, {
        dark,
        transition: director.transition,
        head: director.head,
        moment: director.moment,
        effort: director.effort,
        prepareHits,
        outfit: loadout,
        follow: loadout.follow,
        reducedMotion: reduced,
        time: blinkState.time,
        blink,
        dragActive: dragging,
        dragVx: snap.dragVx,
        dragVy: snap.dragVy,
        lookX: hovered ? lookX : undefined,
        lookY: hovered ? lookY : undefined,
      })
      if (loadout.controls?.burst) director.paint(ctx, width, height, now + testClock, loadout.controls.combo)
    },
    dispose() {
      brain.dispose()
      vfx.clear()
      hitTest = undefined
    },
  }
}
