import { describe, expect, it } from 'vitest'
import { rhythmDuration, tailBeat } from './actions/rhythm'
import { MascotBrain } from './brain'
import { MascotVfx } from './effects'
import { interactionDefaults } from './options'
import { playPose } from './anatomy/paws'

describe('MascotBrain', () => {
  it.each(['left', 'right', 'middle'] as const)('blocks rhythm while %s is held', (button) => {
    const brain = new MascotBrain()
    brain.onInput({ type: 'mouseDown', button })
    brain.update(1)
    expect(brain.playRhythm()).toBe(false)
    brain.onInput({ type: 'mouseUp', button })
    brain.update(1)
    expect(brain.playRhythm()).toBe(true)
  })

  it('returns from drawing on the first key without replaying the interrupted activity', () => {
    const brain = new MascotBrain({ autonomous: true, seed: 1 })
    for (let i = 0; i < 220; i++) {
      if (brain.update(0.1).pastime?.amount === 1) break
    }
    expect(brain.update(0).pastime).toMatchObject({ kind: 'draw', amount: 1 })
    brain.onInput({ type: 'keyDown', zone: 'leftMid' })
    expect(playPose(brain.update(0.03), false).left.press).toBeGreaterThan(0.9)
    expect(brain.update(0.25).pastime).toBeUndefined()
    brain.onInput({ type: 'keyUp', zone: 'leftMid' })
    expect(brain.update(1).pastime).toBeUndefined()
  })

  it('joins the current beat without typing or replaying beats after interruption', () => {
    const brain = new MascotBrain()
    expect(brain.playRhythm(0.32)).toBe(true)
    const first = brain.update(0)
    expect(first.activity).toMatchObject({ kind: 'rhythm', frame: { left: 1, right: 0 } })
    expect(tailBeat(0.32)).toBe(0)
    expect(tailBeat(0.44)).toBeCloseTo(1)
    const second = brain.update(0.3)
    expect(second.activity).toMatchObject({ kind: 'rhythm', frame: { left: 0, right: 1 } })
    expect(second).toMatchObject({ cps: 0, comboHeat: 0 })
    expect(brain.drainVfx()).toEqual([])
    brain.onInput({ type: 'keyDown', zone: 'leftTop' })
    expect(brain.update(0).activity).toBeNull()
    expect(brain.update(0.5).activity).toBeNull()
    expect(brain.playRhythm(rhythmDuration)).toBe(false)
    expect(brain.playRhythm()).toBe(false)
    brain.onInput({ type: 'keyUp', zone: 'leftTop' })
    expect(brain.playRhythm()).toBe(true)
  })

  it.each(['space', 'enter'] as const)('双爪响应 %s 和长按', (zone) => {
    const brain = new MascotBrain()
    brain.onInput({ type: 'keyDown', zone })
    expect(brain.update(1).play).toMatchObject({ leftHeld: true, rightHeld: true })
    brain.onInput({ type: 'keyUp', zone })
    expect(brain.update(0.3).play).toMatchObject({ leftHeld: false, rightHeld: false })
  })
  it('按键、鼠标左右爪各自保持并超时清理', () => {
    const b = new MascotBrain()
    b.onInput({ type: 'keyDown', zone: 'leftTop' })
    b.onInput({ type: 'mouseDown', button: 'right' })
    expect(b.update(0.2).play).toMatchObject({ leftHeld: true, rightHeld: true })
    b.onInput({ type: 'mouseUp', button: 'right' })
    expect(b.update(0.2).play).toMatchObject({ leftHeld: true, rightHeld: false })
    expect(b.update(9).play.leftHeld).toBe(false)
  })
  it('关闭自主动作不会触发打盹，也不影响真实输入和手动预览', () => {
    const b = new MascotBrain({ autonomous: true })
    b.configure({ ...interactionDefaults, autonomous: false })
    expect(b.update(100)).toMatchObject({ expression: 'normal', activity: null })
    b.preview('peekaboo')
    expect(b.update(0.5).cat.hide).toBeGreaterThan(0)
    b.onInput({ type: 'wheel', dy: 1 })
    expect(b.update(0.01).play.right).toBeCloseTo(0.01)
  })
  it('摸头、近距离躲藏、眼神和击掌可以独立关闭', () => {
    const b = new MascotBrain()
    b.configure({ ...interactionDefaults, petting: false, peekaboo: false, follow: false, highFive: false })
    b.pet(1)
    expect(b.drainVfx()).toEqual([])
    b.setPointer(0.3, 0, true)
    b.update(0.1)
    expect(b.update(0.9)).toMatchObject({ activity: null, cat: { hide: 0 }, play: { x: 0 } })
    b.tapPlay(0)
    expect(b.update(0.6).cat.left).toBe(0)
    b.configure(interactionDefaults)
    b.tapPlay(0)
    expect(b.update(0.6).cat.left).toBeGreaterThan(0.5)
  })
  it('特效会过期，关闭时不产生新粒子', () => {
    const v = new MascotVfx()
    v.ingest([{ type: 'heart', x: 0, y: 0 }], 'off')
    expect(v.hasActive()).toBe(false)
    v.ingest([{ type: 'zzz', x: 0, y: 0 }])
    expect(v.hasActive()).toBe(true)
    v.update(2)
    expect(v.hasActive()).toBe(false)
  })
  it('measures rolling typing speed without auto-repeat and cools after a burst', () => {
    const brain = new MascotBrain()
    for (let i = 0; i < 10; i++) {
      brain.onInput({ type: 'keyDown', zone: 'rightMid' })
      brain.update(0.08)
    }
    brain.onInput({ type: 'keyDown', zone: 'rightMid', repeat: true })
    const fast = brain.update(0)
    expect(fast).toMatchObject({ cps: 5, wpm: 60, expression: 'focus' })
    expect(fast.comboHeat).toBeGreaterThan(0.65)
    expect(fast.comboHeat).toBeLessThanOrEqual(1)
    const cooling = brain.update(1.5)
    expect(cooling.cps).toBeGreaterThan(0)
    expect(cooling.cps).toBeLessThan(fast.cps)
    expect(cooling.comboHeat).toBeLessThan(fast.comboHeat)
    expect(cooling.expression).toBe('normal')
    expect(brain.update(5)).toMatchObject({ cps: 0, wpm: 0, expression: 'normal' })
  })

  it('wakes on a short key press after skipped draws and snapshots without advancing time', () => {
    let now = 0
    const brain = new MascotBrain({ now: () => now, autonomous: false })
    for (let i = 1; i <= 3; i++) {
      now = i / 120
      brain.advance(0)
      expect(brain.active).toBe(false)
    }
    brain.onInput({ type: 'keyDown', zone: 'leftBot' })
    brain.onInput({ type: 'keyUp', zone: 'leftBot' })
    now += 1 / 120
    brain.advance(0)
    expect(brain.active).toBe(true)
    expect(brain.idleSeconds).toBeCloseTo(1 / 120)
    now += 0.5
    const frame = brain.snapshot()
    expect(frame.idleSeconds).toBe(brain.idleSeconds)
    expect(playPose(frame, false).left.press).toBe(1)
    brain.advance(0)
    expect(playPose(brain.snapshot(), false).left.press).toBe(0)
  })

  it('preserves a short keystroke between frames without counting elapsed time twice', () => {
    let now = 10
    const brain = new MascotBrain({ now: () => now })
    now += 0.12
    brain.onInput({ type: 'keyDown', zone: 'leftBot' })
    brain.onInput({ type: 'keyUp', zone: 'leftBot' })
    now += 0.02
    const frame = brain.update(0.14)
    expect(playPose(frame, false).left.press).toBe(1)
    expect(frame.idleSeconds).toBeCloseTo(0.02)
    expect(playPose(brain.update(0.3), false).left.press).toBe(0)
  })

  it('falls asleep in stages and stops emitting sleep effects immediately on input', () => {
    const brain = new MascotBrain()
    expect(brain.update(44).expression).toBe('normal')
    expect(brain.update(1).expression).toBe('drowsy')
    expect(brain.update(45).expression).toBe('sleep')
    expect(brain.drainVfx()).toMatchObject([{ type: 'zzz' }])
    brain.update(2)
    expect(brain.drainVfx()).toMatchObject([{ type: 'zzz' }])
    brain.onInput({ type: 'mouseMove', nx: 0, ny: 0 })
    expect(brain.update(0).expression).toBe('wide')
    expect(brain.update(0.34).expression).toBe('wide')
    expect(brain.update(0.02).expression).toBe('normal')
    brain.update(3)
    expect(brain.drainVfx()).toEqual([])
  })

  it('wakes on touch and restarts the idle timer', () => {
    const brain = new MascotBrain()
    brain.update(45)
    brain.pet(1)
    expect(brain.update(0).expression).toBe('wide')
    brain.update(90)
    brain.poke(0, 0)
    expect(brain.update(0).expression).toBe('wide')
    expect(brain.update(44).expression).toBe('normal')
    expect(brain.update(1).expression).toBe('drowsy')
  })

  it('counts only recent pokes, recovers from dizziness and responds to petting', () => {
    const brain = new MascotBrain({ seed: 42 })
    brain.poke(0, 0)
    brain.update(2.1)
    for (let i = 0; i < 3; i++) brain.poke(0, 0)
    expect(brain.update(0).expression).toBe('normal')
    brain.poke(0.1, -0.3)
    expect(brain.update(0)).toMatchObject({ expression: 'dizzy', squash: 1 })
    expect(brain.drainVfx().at(-1)).toMatchObject({ type: 'bubble', x: 0.1, y: -0.3 })
    expect(brain.update(2.19).expression).toBe('dizzy')
    expect(brain.update(0.02).expression).toBe('normal')
    brain.pet(0.5)
    const first = brain.update(0)
    expect(first.expression).toBe('happy')
    expect(brain.drainVfx()).toMatchObject([{ type: 'heart' }])
    brain.pet(0.5)
    expect(brain.update(0).affection).toBeGreaterThan(first.affection)
    expect(brain.update(1).expression).toBe('normal')
  })

  it('clamps drag velocity and clears all transient state on reset and disposal', () => {
    const brain = new MascotBrain()
    const initial = brain.update(0)
    brain.setDragging(true, 8, -3)
    expect(brain.update(0)).toMatchObject({ dragging: true, dragVx: 1, dragVy: -1 })
    brain.setDragging(false)
    expect(brain.update(0)).toMatchObject({ dragging: false, dragVx: 0, dragVy: 0 })
    brain.preview('rhythm')
    brain.setDragging(true)
    expect(brain.update(0.5).activity).toBeNull()
    brain.setDragging(false)
    brain.pet(1)
    for (let i = 0; i < 3; i++) brain.poke(0, 0)
    brain.onInput({ type: 'mod', active: true })
    brain.onInput({ type: 'mouseDown', button: 'left' })
    brain.onInput({ type: 'keyDown', zone: 'space' })
    brain.reset()
    expect(brain.update(0)).toEqual(initial)
    expect(brain.drainVfx()).toEqual([])
    brain.poke(0, 0)
    expect(brain.update(0).expression).toBe('normal')
    brain.onInput({ type: 'keyDown', zone: 'enter' })
    brain.dispose()
    brain.onInput({ type: 'keyDown', zone: 'space' })
    expect(brain.update(100)).toEqual(initial)
    expect(brain.drainVfx()).toEqual([])
  })
})

describe('桌面连击', () => {
  it('不同分区命中不同琴键，长按不产生额外拍击，上一帧保持不变', () => {
    const brain = new MascotBrain()
    const seq = new Set<number>()
    for (const zone of [
      'leftTop',
      'leftMid',
      'leftBot',
      'rightTop',
      'rightMid',
      'rightBot',
      'enter',
      'space',
      'backspace',
    ] as const) {
      brain.onInput({ type: 'keyDown', zone })
      const first = brain.update(0.01)
      seq.add(first.pianoKey)
      brain.onInput({ type: 'keyDown', zone, repeat: true })
      expect(brain.update(0.01).strikeId).toBe(first.strikeId)
      brain.onInput({ type: 'keyUp', zone })
    }
    expect(seq.size).toBe(9)
    const last = brain.update(0.01)
    brain.tapPlay(-0.9)
    expect(brain.update(0.01).pianoKey).toBe(0)
    expect(last.pianoKey).toBe(13)
  })
  it('连击加速转盘和扫光，停手后衰减，减少动态时不旋转或扫光', () => {
    const brain = new MascotBrain()
    brain.tapPlay(-0.4)
    const first = brain.update(0.03)
    for (let i = 0; i < 7; i++) {
      brain.onInput({ type: 'keyDown', zone: 'leftMid' })
      brain.onInput({ type: 'keyUp', zone: 'leftMid' })
      brain.update(0.06)
    }
    const busy = brain.update(0)
    const next = brain.update(0.03)
    expect(next.discAngle - busy.discAngle).toBeGreaterThan(first.discAngle)
    expect(next.sweep).not.toBe(busy.sweep)
    expect(playPose(next, false).wave).toBeGreaterThan(0.5)
    expect(playPose(next, true)).toMatchObject({ wave: 0, discAngle: 0 })
    const end = brain.update(8)
    expect(end.pressure).toBeLessThan(0.001)
    expect(brain.update(0.1).discAngle).toBe(end.discAngle)
  })
  it('特效关闭或减少动态时不发射，恢复后不补播', () => {
    const brain = new MascotBrain(),
      fx = new MascotVfx()
    brain.setEffectsEnabled(false)
    brain.tapPlay(0)
    brain.pet(1)
    brain.poke(0, 0)
    const snap = brain.update(0.01)
    fx.react(snap, { effects: 'off', vfxTheme: 'matrix' }, false)
    fx.react(snap, { effects: 'full', vfxTheme: 'matrix' }, false)
    expect(fx.hasActive()).toBe(false)
    expect(brain.drainVfx()).toEqual([])
    brain.setEffectsEnabled(true)
    brain.setMotionEnabled(false)
    brain.pet(1)
    brain.tapPlay(0.3)
    fx.react(brain.update(0.01), { effects: 'full', vfxTheme: 'coins' }, true)
    expect(brain.drainVfx()).toEqual([])
    expect(fx.hasActive()).toBe(false)
  })
  it('每拍只发一次，轻微强度更少，高频输入不突破固定容量', () => {
    const brain = new MascotBrain(),
      fx = new MascotVfx()
    brain.tapPlay(0.25)
    const first = brain.update(0.01)
    fx.react(first, { effects: 'subtle', vfxTheme: 'rainbow' }, false)
    fx.react(first, { effects: 'subtle', vfxTheme: 'rainbow' }, false)
    expect(fx.bursts.count).toBe(1)
    for (let i = 0; i < 100; i++) {
      brain.tapPlay(0)
      fx.react(brain.update(0.01), { effects: 'full', vfxTheme: 'jets' }, false)
      if (i === 0) expect(fx.bursts.count).toBe(5)
    }
    expect(fx.bursts.count).toBe(32)
    fx.update(1)
    expect(fx.hasActive()).toBe(false)
  })
})
