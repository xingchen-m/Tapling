import { createBlinkState, stepBlink } from '../../engine/animation/frameLoop'
import { caps } from '../../engine/input/keys'
import { PettingGesture } from '../../engine/input/petting'
import type { MascotLoadout } from '../../shared/types'
import type { CharacterSession, SessionContext } from '../contract'
import { drawPuff, hitPuff, type PuffMood, type PuffMove } from './anatomy'
import { puffSkins } from './skins'
import { puffStations } from './stations'

const MOVE_DURATION: Record<PuffMove, number> = {
  scream: 2.2,
  flop: 2.6,
  frenzy: 2.2,
  cheer: 2.0,
  nap: 3.4,
}

export function createSession({ now: clock, preview, checking }: SessionContext): CharacterSession<PuffMove> {
  const blinkState = createBlinkState()
  const petting = new PettingGesture()
  let loadout: MascotLoadout
  let motionEnabled = true
  let stageWidth = 240
  let stageHeight = 200
  let lastDraw = 0
  let idle = 0
  let testIdle = 0

  let lookX = 0
  let lookY = 0
  let leftTap = 0
  let rightTap = 0
  let leftHold = false
  let rightHold = false
  let mouseX = 0
  let mouseY = 0
  let targetMouseX = 0
  let targetMouseY = 0
  let mousePress = 0
  let keyLitCol = 2
  let keyLitRow = 1
  let keyLitUntil = -Infinity
  let comboHeat = 0
  let bounce = 0
  let happyUntil = -Infinity
  let move: PuffMove | undefined
  let moveStart = -Infinity
  let dragVx = 0
  let clicks: number[] = []
  let activeUntil = -Infinity

  function wake(duration = 0.6) {
    const t = clock() / 1000
    idle = 0
    activeUntil = Math.max(activeUntil, t + duration)
  }

  function startMove(next: PuffMove) {
    const t = clock() / 1000
    move = next
    moveStart = t
    idle = 0
    activeUntil = Math.max(activeUntil, t + MOVE_DURATION[next])
  }

  function currentMood(t: number, sleeping: boolean): PuffMood {
    if (move === 'scream' || move === 'flop') return 'scream'
    if (move === 'cheer') return 'happy'
    if (move === 'nap' || sleeping) return 'nap'
    if (move === 'frenzy') return comboHeat > 0.65 ? 'scream' : 'focus'
    if (t < happyUntil) return 'happy'
    if (comboHeat >= 0.85) return 'scream'
    if (comboHeat >= 0.35) return 'focus'
    return 'normal'
  }

  function releaseInput() {
    leftHold = false
    rightHold = false
    mousePress = 0
    keyLitUntil = -Infinity
    targetMouseX = 0
    targetMouseY = 0
    comboHeat = 0
  }

  return {
    get active() {
      const t = clock() / 1000
      return Boolean(move) || t < activeUntil || t < happyUntil || comboHeat > 0.1 || leftHold || rightHold
    },
    get idleSeconds() {
      return testIdle || idle
    },
    configure(next) {
      if (loadout && (loadout.desk !== next.desk || loadout.stationMode !== next.stationMode)) {
        releaseInput()
        move = undefined
      }
      loadout = next
    },
    motion(enabled) {
      motionEnabled = enabled
      if (!enabled) {
        move = undefined
        bounce = 0
        releaseInput()
      }
    },
    preview(next) {
      if (!motionEnabled) return
      startMove(next)
    },
    input(event) {
      const controls = loadout?.controls
      const isKey = event.type === 'keyDown' || event.type === 'keyUp' || event.type === 'mod'
      if (controls && (isKey ? !controls.keyboard : !controls.mouse)) return false
      if (event.type === 'mouseMove' && controls && !controls.movement) return false
      if (event.type === 'wheel' && controls && !controls.scroll) return false

      const t = clock() / 1000
      if (move && move !== 'frenzy' && event.type !== 'keyUp' && event.type !== 'mouseUp') move = undefined
      wake(0.85)

      if (event.type === 'keyDown') {
        const cap = event.capX !== undefined ? caps[event.capX] : undefined
        const isLeft = event.zone.startsWith('left') || event.zone === 'mod'
        if (event.zone === 'space' || event.zone === 'enter') {
          leftTap = rightTap = 1
          leftHold = rightHold = true
        } else if (isLeft) {
          leftTap = 1
          leftHold = true
        } else {
          rightTap = 1
          rightHold = true
        }
        if (cap) {
          keyLitCol = Math.min(5, Math.floor((cap.x / 15) * 6))
          keyLitRow = Math.min(2, Math.floor((cap.y / 5) * 3))
        } else {
          keyLitCol = isLeft ? 1 : 4
          keyLitRow = event.zone.includes('Top') ? 0 : event.zone.includes('Bot') ? 2 : 1
        }
        if (!controls || controls.depress) keyLitUntil = t + 0.16
        if (!event.repeat) {
          comboHeat = Math.min(1, comboHeat + 0.16)
          bounce = Math.min(1, bounce + 0.25)
        }
        return true
      }
      if (event.type === 'keyUp') {
        if (!event.zone) {
          leftHold = rightHold = false
        } else if (event.zone === 'space' || event.zone === 'enter') {
          leftHold = rightHold = false
        } else if (event.zone.startsWith('left') || event.zone === 'mod') {
          leftHold = false
        } else {
          rightHold = false
        }
        return true
      }
      if (event.type === 'mod') {
        leftHold = event.active
        if (event.active) leftTap = 0.8
        return true
      }
      if (event.type === 'mouseMove') {
        const travel = (controls?.travel ?? 75) / 100
        targetMouseX = Math.max(-1, Math.min(1, event.nx)) * travel
        targetMouseY = Math.max(-1, Math.min(1, event.ny)) * travel
        lookX = Math.max(-1, Math.min(1, event.nx)) * 0.7
        lookY = Math.max(-1, Math.min(1, event.ny)) * 0.5
        return true
      }
      if (event.type === 'mouseDown') {
        mousePress = 1
        bounce = Math.min(1, bounce + 0.22)
        return true
      }
      if (event.type === 'mouseUp') {
        mousePress = 0
        return true
      }
      if (event.type === 'wheel') {
        bounce = Math.min(1, bounce + 0.14)
        return true
      }
      return false
    },
    releaseInput,
    hit(x, y) {
      const mode = loadout?.stationMode ?? puffStations.defaultMode(loadout?.desk ?? 'computer')
      return hitPuff(stageWidth, stageHeight, mode, x, y) !== 'none'
    },
    press(x, y) {
      const mode = loadout?.stationMode ?? puffStations.defaultMode(loadout?.desk ?? 'computer')
      const part = hitPuff(stageWidth, stageHeight, mode, x, y)
      if (part === 'none') return
      return () => {
        const t = clock() / 1000
        if (part === 'desk') {
          leftTap = rightTap = 1
          keyLitUntil = t + 0.18
          bounce = 0.5
          wake(0.6)
          return
        }
        if (part === 'body') {
          if (loadout.highFive) startMove('cheer')
          else {
            happyUntil = t + 0.9
            bounce = 0.6
            wake(0.9)
          }
          return
        }
        clicks = clicks.filter((at) => t - at <= 1.8)
        clicks.push(t)
        if (clicks.length >= 4) {
          clicks = []
          startMove('scream')
        } else {
          happyUntil = t + 1.0
          bounce = 0.55
          wake(1.0)
        }
      }
    },
    hover(event) {
      if (!event) {
        lookX = 0
        lookY = 0
        petting.reset()
        return
      }
      const { offsetX: x, offsetY: y, clientX, timeStamp } = event
      if (loadout?.follow) {
        lookX = Math.tanh((x / stageWidth - 0.5) * 3.4)
        lookY = Math.tanh((y / stageHeight - 0.5) * 3.0)
      }
      const mode = loadout?.stationMode ?? puffStations.defaultMode(loadout?.desk ?? 'computer')
      if (loadout?.petting && hitPuff(stageWidth, stageHeight, mode, x, y) === 'head') {
        if (petting.move(clientX, timeStamp)) {
          const t = clock() / 1000
          happyUntil = t + 1.1
          bounce = Math.max(bounce, 0.3)
          wake(1.1)
        }
      } else {
        petting.reset()
      }
    },
    drag(active, vx = 0) {
      dragVx = active ? Math.max(-1, Math.min(1, vx)) : 0
      if (active) {
        move = undefined
        wake(0.5)
      }
    },
    advanceCheck(nextIdle) {
      testIdle = nextIdle
      idle = nextIdle
      move = undefined
    },
    draw({ ctx, width, height, now, dark, reduced, dragging }) {
      stageWidth = width
      stageHeight = height
      const t = now / 1000
      const maxStep = idle >= 90 ? 0.2 : 0.06
      const dt = lastDraw ? Math.min(maxStep, Math.max(0, (now - lastDraw) / 1000)) : 1 / 60
      lastDraw = now
      const blink = stepBlink(blinkState, dt)

      if (!dragging && t >= activeUntil && !leftHold && !rightHold) idle += dt
      const decay = Math.exp(-dt * 9)
      if (!leftHold) leftTap *= decay
      if (!rightHold) rightTap *= decay
      if (mousePress > 0 && mousePress < 1) mousePress *= Math.exp(-dt * 12)
      mouseX += (targetMouseX - mouseX) * (1 - Math.exp(-dt * 18))
      mouseY += (targetMouseY - mouseY) * (1 - Math.exp(-dt * 18))
      bounce *= Math.exp(-dt * 10)
      comboHeat *= Math.exp(-dt * 0.9)

      let moveT = 0
      if (move) {
        const span = MOVE_DURATION[move]
        moveT = (t - moveStart) / span
        if (moveT >= 1) {
          move = undefined
          moveT = 0
        } else if (move === 'frenzy' && !reduced) {
          const wave = Math.sin(blinkState.time * 28)
          leftTap = wave > 0 ? 1 : 0.12
          rightTap = wave > 0 ? 0.12 : 1
          keyLitCol = Math.floor(blinkState.time * 11) % 6
          keyLitRow = Math.floor(blinkState.time * 7) % 3
          keyLitUntil = t + 0.08
          comboHeat = Math.max(comboHeat, 0.72)
        }
      }

      const skin = puffSkins[loadout.skin as keyof typeof puffSkins] ?? puffSkins.cream
      const mode = loadout.stationMode ?? puffStations.defaultMode(loadout.desk)
      const sleeping = !preview && !checking && loadout.autonomous && (testIdle || idle) >= 90
      const mood = currentMood(t, sleeping)
      const wagSpeed = mood === 'scream' ? 18 : mood === 'happy' ? 11 : mood === 'nap' ? 1.5 : 3.6
      const wag = reduced ? 0 : Math.sin(blinkState.time * wagSpeed)

      drawPuff(ctx, width, height, {
        skin,
        mode,
        desk: loadout.desk,
        dark,
        reduced,
        time: blinkState.time,
        blink,
        lookX: loadout.follow ? lookX : 0,
        lookY: loadout.follow ? lookY : 0,
        leftTap,
        rightTap,
        mouseX,
        mouseY,
        mousePress,
        keyLitCol,
        keyLitRow,
        keyLit: t < keyLitUntil,
        comboHeat,
        move,
        moveT,
        mood,
        wag,
        bounce,
        flipped: Boolean(loadout.controls?.right),
        dragging,
        dragVx,
      })
    },
    dispose() {
      releaseInput()
      move = undefined
      activeUntil = -Infinity
      happyUntil = -Infinity
      petting.reset()
    },
  }
}
