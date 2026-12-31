import { describe, expect, it } from 'vitest'
import { rhythmDuration } from './actions/rhythm'
import { MascotBrain, tapMascot } from './brain'
import { capIndex } from '../../engine/input/keys'
import { resolveIntent } from './actions/intent'
import { MascotVfx } from './effects'
import { interactionDefaults } from './options'
import { playPose } from './anatomy/paws'

describe('MascotBrain', () => {
  it.each(['left', 'right', 'middle'] as const)('blocks rhythm while %s is held', (button) => {
    const brain = new MascotBrain()
    brain.onInput({ type: 'mouseDown', button })
    brain.update(1)
    brain.preview('rhythm')
    expect(brain.update(0).activity).toBeNull()
    brain.onInput({ type: 'mouseUp', button })
    expect(brain.update(1).activity).toBeNull()
    brain.preview('rhythm')
    expect(brain.update(0).activity?.kind).toBe('rhythm')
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

  it('节奏预览按时左右落爪，不计入输入，被打断后不补拍', () => {
    const brain = new MascotBrain()
    brain.preview('rhythm')
    const first = brain.update(0.32)
    expect(first.activity).toMatchObject({ kind: 'rhythm', frame: { left: 1, right: 0 } })
    const second = brain.update(0.3)
    expect(second.activity).toMatchObject({ kind: 'rhythm', frame: { left: 0, right: 1 } })
    expect(second).toMatchObject({ strikeId: 0, comboHeat: 0 })
    expect(brain.drainVfx()).toEqual([])
    brain.onInput({ type: 'keyDown', zone: 'leftTop' })
    expect(brain.update(0).activity).toBeNull()
    expect(brain.update(0.5).activity).toBeNull()
    brain.preview('rhythm')
    brain.onInput({ type: 'keyUp', zone: 'leftTop' })
    expect(brain.update(0).activity).toBeNull()
    brain.preview('rhythm')
    expect(brain.update(0).activity?.kind).toBe('rhythm')
    expect(brain.update(rhythmDuration + 0.01).activity).toBeNull()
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
  it('连续修饰键状态会续期，丢失最终释放时键帽和动作同时超时', () => {
    const brain = new MascotBrain()
    brain.configure({ ...interactionDefaults, desk: 'computer' })
    brain.onInput({ type: 'mod', active: true })
    brain.update(6)
    brain.onInput({ type: 'mod', active: true })
    const held = brain.update(3)
    expect(held.mod).toBe(true)
    expect(held.computer!.lit).toHaveLength(1)
    expect(brain.update(5.1)).toMatchObject({ mod: false, computer: { contact: -1, lit: [] } })
    brain.preview('drink')
    expect(brain.update(0.6).pastime?.kind).toBe('drink')
  })

  it('本地光标离开后保留视线回正，同时允许首个系统鼠标事件接管', () => {
    const brain = new MascotBrain()
    brain.configure({ ...interactionDefaults, desk: 'computer', peekaboo: false })
    const move = { type: 'mouseMove', nx: -1, ny: 0, positioned: true } as const
    brain.setPointer(0.8, 0.4, true)
    expect(brain.onInput(move)).toBe(false)
    const watching = brain.update(0.8).activity
    brain.setPointer(0, 0, false)
    const fading = brain.update(0.05).activity
    expect(watching?.kind).toBe('watch')
    expect(fading?.kind).toBe('watch')
    if (watching?.kind === 'watch' && fading?.kind === 'watch') {
      expect(fading.strength).toBeLessThan(watching.strength)
      expect(fading.strength).toBeGreaterThan(0)
    }
    expect(brain.onInput(move)).toBe(true)
    expect(brain.update(0).computer!.x).toBeLessThan(0)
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
    b.pet()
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
  it('长按重复不增加连击热度，速打停下后表情恢复', () => {
    const brain = new MascotBrain()
    for (let i = 0; i < 10; i++) {
      brain.onInput({ type: 'keyDown', zone: 'rightMid' })
      brain.update(0.08)
    }
    const before = brain.snapshot()
    brain.onInput({ type: 'keyDown', zone: 'rightMid', repeat: true })
    const fast = brain.update(0)
    expect(fast).toMatchObject({ comboHeat: before.comboHeat, strikeId: before.strikeId, expression: 'focus' })
    expect(fast.comboHeat).toBeGreaterThan(0.65)
    expect(fast.comboHeat).toBeLessThanOrEqual(1)
    const cooling = brain.update(1.5)
    expect(cooling.comboHeat).toBeLessThan(fast.comboHeat)
    expect(cooling.expression).toBe('normal')
    expect(brain.update(5).comboHeat).toBeLessThan(0.01)
  })

  it('连击间隔只看上一次有效按键，释放输入后重新起算', () => {
    const brain = new MascotBrain()
    const key = { type: 'keyDown', zone: 'leftMid' } as const
    brain.onInput(key)
    const initial = brain.snapshot().comboHeat
    brain.update(0.3)
    brain.onInput({ ...key, repeat: true })
    const paused = brain.update(0.06).comboHeat
    brain.onInput(key)
    expect(brain.snapshot().comboHeat - paused).toBeCloseTo(initial)
    const recent = brain.update(0.1).comboHeat
    brain.onInput(key)
    expect(brain.snapshot().comboHeat - recent).toBeGreaterThan(initial)
    brain.releaseInput()
    brain.onInput(key)
    expect(brain.snapshot().comboHeat).toBe(initial)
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
    brain.pet()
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
    brain.pet()
    const first = brain.update(0)
    expect(first.expression).toBe('happy')
    expect(brain.drainVfx()).toMatchObject([{ type: 'heart' }])
    brain.pet()
    expect(brain.drainVfx()).toMatchObject([{ type: 'heart' }])
    const rubbing = brain.update(1)
    expect(rubbing.touch!.lean).toBeGreaterThan(0)
    expect(rubbing.expression).toBe('normal')
    expect(brain.update(1).touch).toBeUndefined()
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
    brain.pet()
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
  it('两侧分别记住落点，松开同一侧最后按下的键即退回仍按住的位置', () => {
    const brain = new MascotBrain()
    const a = capIndex('KeyA')!, d = capIndex('KeyD')!, l = capIndex('KeyL')!
    brain.onInput({ type: 'keyDown', zone: 'leftMid', capX: a })
    brain.onInput({ type: 'keyDown', zone: 'rightMid', capX: l })
    const first = brain.update(0.1)
    expect(first.leftKey).toBeLessThan(7)
    expect(first.rightKey).toBeGreaterThanOrEqual(7)
    brain.onInput({ type: 'keyDown', zone: 'leftMid', capX: d })
    const chord = brain.update(0.1)
    expect(chord.leftKey).not.toBe(first.leftKey)
    expect(chord.rightKey).toBe(first.rightKey)
    brain.onInput({ type: 'keyDown', zone: 'leftMid', capX: a, repeat: true })
    expect(brain.update(0.05).leftKey).toBe(chord.leftKey)
    brain.onInput({ type: 'keyUp', zone: 'leftMid', capX: d })
    expect(brain.update(0)).toMatchObject({
      leftKey: first.leftKey, rightKey: first.rightKey, play: { leftHeld: true, rightHeld: true },
    })
    brain.onInput({ type: 'keyUp', zone: 'leftMid', capX: a })
    expect(brain.update(0.1).play).toMatchObject({ leftHeld: false, rightHeld: true })
    expect(brain.update(9).play.rightHeld).toBe(false)
  })

  it('匿名分区同区计数，双爪键释放后回到各自原键，鼠标不挤走另一边', () => {
    const brain = new MascotBrain()
    for (const zone of ['leftTop', 'leftTop', 'rightBot', 'space'] as const)
      brain.onInput({ type: 'keyDown', zone })
    expect(brain.update(0.1)).toMatchObject({ leftKey: 6, rightKey: 7 })
    brain.onInput({ type: 'keyUp', zone: 'space' })
    brain.onInput({ type: 'keyUp', zone: 'leftTop' })
    expect(brain.update(0.1)).toMatchObject({
      leftKey: 1, rightKey: 12, play: { leftHeld: true, rightHeld: true },
    })
    brain.onInput({ type: 'mouseDown', button: 'left' })
    expect(brain.update(0)).toMatchObject({ leftKey: 3, rightKey: 12 })
    brain.onInput({ type: 'mouseUp', button: 'left' })
    expect(brain.update(0)).toMatchObject({ leftKey: 1, rightKey: 12 })
    brain.onInput({ type: 'keyUp' })
    expect(brain.update(0).play).toMatchObject({ leftHeld: false, rightHeld: false })
  })

  it('鼠标与按键按先后顺序接管同一只手，单独释放键盘时还保留按住的鼠标', () => {
    const brain = new MascotBrain()
    brain.onInput({ type: 'keyDown', zone: 'leftTop' })
    brain.onInput({ type: 'mouseDown', button: 'left' })
    brain.onInput({ type: 'keyDown', zone: 'rightTop' })
    brain.onInput({ type: 'keyUp', zone: 'rightTop' })
    expect(brain.update(0).leftKey).toBe(3)
    brain.onInput({ type: 'keyDown', zone: 'leftBot' })
    expect(brain.update(0).leftKey).toBe(5)
    brain.onInput({ type: 'keyUp' })
    expect(brain.update(0)).toMatchObject({ leftKey: 3, play: { leftHeld: true, rightHeld: false } })
    brain.onInput({ type: 'mouseUp', button: 'left' })
    expect(brain.update(0).play.leftHeld).toBe(false)
  })

  it('匿名同区、实体键独立释放，挂起恢复后无需先绘制就能点播', () => {
    let now = 0
    const brain = new MascotBrain({ autonomous: true, now: () => now })
    brain.configure({ ...interactionDefaults, desk: 'computer' })
    const zone = 'leftMid'
    const capX = capIndex('KeyF')!
    brain.onInput({ type: 'keyDown', zone })
    brain.onInput({ type: 'keyDown', zone })
    brain.onInput({ type: 'keyDown', zone, capX })
    brain.onInput({ type: 'keyUp', zone })
    brain.onInput({ type: 'keyUp', zone, capX })
    now = 0.4
    expect(brain.update(0).computer?.lit).toMatchObject([{ exact: false }])
    expect(brain.onInput({ type: 'keyUp', zone, capX })).toBe(false)
    now = 10
    brain.preview('drink')
    expect(brain.onInput({ type: 'keyUp', zone })).toBe(false)
    now += 0.5
    const frame = brain.update(0)
    expect(frame.computer?.lit).toHaveLength(0)
    expect(resolveIntent(frame)).toEqual({ left: 'grip', right: 'grip', mouth: 'prop' })
  })

  it('点击已经按住的电脑桌键帽或鼠标不会误发抬起事件', () => {
    const brain = new MascotBrain()
    brain.configure({ ...interactionDefaults, desk: 'computer' })
    const key = capIndex('KeyA')!
    brain.onInput({ type: 'keyDown', zone: 'leftMid', capX: key })
    brain.onInput({ type: 'mouseDown', button: 'right' })
    brain.tapPlay(0, key)
    brain.tapPlay(0, 'right')
    const frame = brain.update(0.6)
    expect(frame.play).toMatchObject({ leftHeld: true, rightHeld: true })
    expect(frame.computer?.lit).toHaveLength(1)
    expect(frame.mouse.buttons.right).toBe(true)
  })

  it.each([-0.01, 0.01])('点击设备中心附近 %s 落在该侧，普通爪子仍能击掌', nx => {
    const brain = new MascotBrain()
    tapMascot(brain, { zone: 'play', strike: true, nx, ny: 0 })
    const frame = brain.update(0.01)
    expect(frame.reaction).toBeUndefined()
    expect(frame.pianoKey).toBe(nx < 0 ? 6 : 7)
    const pose = playPose(frame, false)
    expect(pose.left.press).toBe(nx < 0 ? 1 : 0)
    expect(pose.right.press).toBe(nx > 0 ? 1 : 0)
    tapMascot(brain, { zone: 'play', part: 'paw', nx, ny: 0 })
    const five = brain.update(0.61)
    expect(five.reaction).toBe('highFive')
    expect(five.cat.left > five.cat.right).toBe(nx < 0)
  })

  it('按住一侧的和弦可用空闲手拍另一只鼓，同侧点击和普通击掌不干扰回退', () => {
    const brain = new MascotBrain()
    brain.configure({ ...interactionDefaults, desk: 'bongo' })
    brain.onInput({ type: 'keyDown', zone: 'leftTop' })
    brain.onInput({ type: 'keyDown', zone: 'leftBot' })
    const chord = brain.update(0.5)
    tapMascot(brain, { zone: 'play', strike: true, nx: -0.9, ny: 0 })
    tapMascot(brain, { zone: 'play', part: 'paw', nx: 0.6, ny: 0 })
    expect(brain.update(0)).toMatchObject({ strikeId: chord.strikeId, leftKey: 5, reaction: undefined })
    tapMascot(brain, { zone: 'play', strike: true, nx: 0.6, ny: 0 })
    const both = brain.update(0.01)
    expect(both).toMatchObject({ strikeId: chord.strikeId + 1, leftKey: 5, rightKey: 11 })
    expect(playPose(both, false)).toMatchObject({ left: { press: 1 }, right: { press: 1 } })
    brain.onInput({ type: 'keyUp', zone: 'leftBot' })
    expect(brain.update(0.5)).toMatchObject({ leftKey: 1, play: { leftHeld: true, rightHeld: false } })
  })

  it('按住鼠标右键仍可点左侧琴键，中键与空格占用双手时不接受另一拍', () => {
    const brain = new MascotBrain()
    brain.configure({ ...interactionDefaults, desk: 'piano' })
    brain.onInput({ type: 'mouseDown', button: 'right' })
    brain.tapPlay(-0.8, undefined, true)
    expect(brain.update(0.01)).toMatchObject({ strikeId: 2, leftKey: 1, rightKey: 10 })
    brain.onInput({ type: 'mouseDown', button: 'middle' })
    brain.tapPlay(-0.8, undefined, true)
    expect(brain.update(0.01)).toMatchObject({ strikeId: 3, leftKey: 6, rightKey: 7 })
    brain.onInput({ type: 'mouseUp', button: 'middle' })
    expect(brain.update(0).rightKey).toBe(10)
    brain.onInput({ type: 'keyDown', zone: 'space' })
    brain.tapPlay(0.9, undefined, true)
    expect(brain.update(0.01)).toMatchObject({ strikeId: 4, leftKey: 6, rightKey: 7 })
  })

  it('同侧连续点击照常计次且能完成抬爪，换侧立即换手', () => {
    const brain = new MascotBrain()
    for (let i = 0; i < 6; i++) {
      brain.setMotionEnabled(true, true)
      brain.update(0.035)
      brain.setMotionEnabled(true, false)
      brain.tapPlay(-0.5)
      brain.update(0.065)
    }
    const first = brain.snapshot()
    expect(first.strikeId).toBe(6)
    expect(first.cat.left).toBeGreaterThan(0.8)
    brain.tapPlay(0.5)
    const other = brain.update(0.6)
    expect(other.cat.right).toBeGreaterThan(0.8)
    expect(other.cat.left).toBeLessThan(0.3)
    brain.onInput({ type: 'keyDown', zone: 'space' })
    brain.onInput({ type: 'keyUp', zone: 'space' })
    expect(brain.update(0.5).reaction).toBeUndefined()
  })

  it('连续蹭脸换侧时接续上一帧，松键后不会继续旧的身体动作', () => {
    const brain = new MascotBrain()
    for (let i = 0; i < 3; i++) brain.pet('cheek', -1)
    const before = brain.update(0.7).touch!
    expect(before.cuddle).toBeGreaterThan(0.5)
    brain.pet('cheek', 1)
    expect(brain.update(0).touch).toEqual(before)
    expect(brain.update(0.2).touch!.lean).toBeGreaterThan(0)
    brain.onInput({ type: 'keyDown', zone: 'leftBot' })
    brain.onInput({ type: 'keyUp', zone: 'leftBot' })
    const free = brain.update(0.4)
    expect(free.play.active).toBe(false)
    expect(free.touch).toMatchObject({ lean: 0, lift: 0, cuddle: 0 })
    expect(free.cat).toMatchObject({ left: 0, right: 0 })
  })

  it('拥抱被打字打断后只留下脸部互动，不覆盖键盘或鼠标', () => {
    const brain = new MascotBrain()
    brain.configure({ ...interactionDefaults, desk: 'computer' })
    for (let i = 0; i < 3; i++) brain.pet('cheek')
    expect(brain.update(0.2).touch!.cuddle).toBeGreaterThan(0)
    brain.onInput({ type: 'keyDown', zone: 'leftMid' })
    const typing = brain.update(0.01)
    expect(typing).toMatchObject({ expression: 'happy', touch: { cuddle: 0 }, cat: { left: 0, right: 0 } })
    expect(typing.computer?.lit).toHaveLength(1)
    expect(resolveIntent(typing)).toMatchObject({ left: 'surface', right: 'surface' })
    brain.onInput({ type: 'mouseMove', nx: -0.5, ny: 0.2, positioned: true })
    const moving = brain.update(0.01)
    expect(moving.computer!.x).toBeLessThan(0)
    expect(moving.computer!.contact).toBe(typing.computer!.contact)
  })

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
    brain.pet()
    brain.poke(0, 0)
    const snap = brain.update(0.01)
    fx.react(snap, { effects: 'off', vfxTheme: 'matrix' }, false)
    fx.react(snap, { effects: 'full', vfxTheme: 'matrix' }, false)
    expect(fx.hasActive()).toBe(false)
    expect(brain.drainVfx()).toEqual([])
    brain.setEffectsEnabled(true)
    brain.setMotionEnabled(false)
    brain.pet()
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
