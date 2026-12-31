import { createBlinkState, stepBlink } from '../../engine/animation/frameLoop'
import { DesktopInput } from '../../engine/input/desktop'
import { caps } from '../../engine/input/keys'
import { PettingGesture } from '../../engine/input/petting'
import type { MascotInputEvent, MascotLoadout } from '../../shared/types'
import { controlDefaults } from '../../storage/controls'
import type { CharacterSession, SessionContext } from '../contract'
import { drawPuff } from './anatomy'
import { PuffBehavior, type PuffMove } from './behavior'
import { PuffHits } from './drawing'
import { followPose, pose, type PuffPose } from './pose'
import { skinFor } from './skins'

export function createSession({ now: clock, preview, checking }: SessionContext): CharacterSession<PuffMove> {
  const now = () => clock() / 1000
  const brain = new PuffBehavior(preview)
  const blink = createBlinkState()
  const strokes = new PettingGesture()
  const hits = new PuffHits()
  let devices = new DesktopInput()
  let look: MascotLoadout
  let last: PuffPose | undefined
  let lastDraw = -Infinity
  let lastMouse = -Infinity
  let lastKey = -Infinity
  let lastInput = -Infinity
  let width = 1, height = 1
  let gazeX = 0, gazeY = 0
  let dragVx = 0
  let motion = true
  let disposed = false

  function releaseInput() {
    devices = new DesktopInput()
    devices.setEffects(false)
    devices.configure(look?.controls ?? controlDefaults)
    strokes.reset()
    lastMouse = lastKey = lastInput = -Infinity
    gazeX = gazeY = 0
    last = undefined
    if (look) brain.reset(now())
  }

  function input(event: MascotInputEvent) {
    if (disposed) return false
    const controls = look.controls ?? controlDefaults
    const key = event.type === 'keyDown' || event.type === 'keyUp' || event.type === 'mod'
    if (key ? !controls.keyboard : !controls.mouse) return false
    if (event.type === 'mouseMove' && !controls.movement) return false
    if (event.type === 'wheel' && !controls.scroll) return false
    const t = now()
    devices.input(event, t)
    lastInput = t
    if (event.type === 'keyUp' || event.type === 'mouseUp' || (event.type === 'mod' && !event.active)) return true
    if (key) lastKey = t
    else lastMouse = t
    const repeat = event.type === 'keyDown' && event.repeat
    brain.input(t, event.type === 'keyDown' && event.zone !== 'mod' && !repeat, repeat)
    return true
  }

  return {
    get active() {
      return !disposed && (devices.holding || brain.moving || now() - lastInput < 0.9)
    },
    get idleSeconds() { return brain.idle(now()) },
    configure(next) {
      const prev = look
      const before = prev?.controls
      const after = next.controls
      const sceneChanged = !prev || prev.stationMode !== next.stationMode || prev.desk !== next.desk
      look = next
      brain.configure(next, now())
      if (sceneChanged || before?.keyboard !== after?.keyboard || before?.mouse !== after?.mouse ||
        before?.game !== after?.game || before?.letters !== after?.letters || before?.right !== after?.right) {
        releaseInput()
        hits.clear()
      } else devices.configure(after ?? controlDefaults)
      if (!next.follow) gazeX = gazeY = 0
      if (!next.petting) strokes.reset()
    },
    motion(enabled, pressed) {
      motion = enabled
      if (look && (!enabled || pressed)) {
        brain.reset(now())
        strokes.reset()
      }
    },
    preview(move) {
      if (!motion || disposed || devices.holding) return
      brain.play(move, 'preview', now())
    },
    input,
    releaseInput,
    hit(x, y) { return hits.locate(x, y) !== undefined },
    press(x, y) {
      const hit = hits.locate(x, y)
      if (hit === undefined) return
      const side = x < width / 2 ? -1 : 1
      return () => {
        if (disposed) return
        if (typeof hit === 'number') {
          const zone = caps[hit].zone
          input({ type: 'keyDown', zone, capX: hit })
          input({ type: 'keyUp', zone, capX: hit })
        } else if (hit === 'mouse') {
          input({ type: 'mouseDown', button: 'left' })
          input({ type: 'mouseUp', button: 'left' })
        } else if (motion && !devices.holding) {
          if (hit === 'head') brain.play('smile', 'petting', now(), side)
          else if (hit === 'tail') brain.play('scream', 'highFive', now())
          else if (hit === 'fish') brain.play('kick', 'highFive', now())
          else if (hit === 'left' || hit === 'right') brain.play('highFive', 'highFive', now(), hit === 'left' ? -1 : 1)
        }
      }
    },
    hover(event) {
      if (!event) {
        gazeX = gazeY = 0
        strokes.reset()
        return
      }
      const { offsetX: x, offsetY: y, clientX, timeStamp } = event
      if (look.follow) {
        gazeX = Math.tanh((x / width - 0.5) * 3.4)
        gazeY = Math.tanh((y / height - 0.5) * 3)
      }
      if (motion && look.petting && !devices.holding && hits.locate(x, y) === 'head') {
        if (strokes.move(clientX, timeStamp)) brain.play('rub', 'petting', now(), x < width / 2 ? -1 : 1)
      } else strokes.reset()
    },
    drag(active, vx = 0) {
      dragVx = active ? Math.max(-1, Math.min(1, vx)) : 0
      if (active) releaseInput()
    },
    advanceCheck(idle) {
      if (checking) brain.advanceCheck(now(), idle)
    },
    draw(frame) {
      if (disposed) return
      const { ctx, dark, pressed, dragging, hovered } = frame
      width = frame.width
      height = frame.height
      const t = frame.now / 1000
      const dt = t - lastDraw
      lastDraw = t
      const reduced = frame.reduced || !motion
      const step = Math.max(0, Math.min(dt, 0.2))
      devices.advance(t, step)
      const board = devices.frame(t)
      const companion = look.stationMode === 'companion'
      const both = !board.pressed && (board.contact >= 0 || t - lastKey < 0.62) &&
        (t - lastMouse > 0.32 || lastKey > lastMouse)
      const beat = brain.sample(t, devices.holding || pressed || dragging, reduced)
      const next = pose({
        beat, board, companion, both, personality: look.personality,
        time: t, blink: stepBlink(blink, step), reduced, dragging, dragVx, pressed,
        gazeX: look.follow ? (hovered ? gazeX : board.x) : 0,
        gazeY: look.follow ? (hovered ? gazeY : board.y) : 0,
      })
      last = followPose(last, next, dt)
      drawPuff(ctx, width, height, last, board, companion, skinFor(look.skin), look.hat, dark, hits)
    },
    dispose() {
      disposed = true
      releaseInput()
      hits.clear()
    },
  }
}
