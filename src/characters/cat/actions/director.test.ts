import { expect, it } from 'vitest'
import { controlDefaults } from '../../../storage/controls'
import type { MascotInputEvent, MascotLoadout } from '../../../shared/types'
import { MascotBrain } from '../brain'
import { interactionDefaults } from '../options'
import { defaultLook } from '../presets'
import { ActionDirector } from './director'
import { Moments } from './moments'
import { PostureTransition } from './transition'
import { resolveIntent } from './intent'

function replay(options: Partial<MascotLoadout> = {}) {
  const loadout: MascotLoadout = {
    ...defaultLook,
    ...interactionDefaults,
    character: 'cat',
    desk: 'computer',
    controls: { ...controlDefaults },
    personality: 'shy',
    ink: 'classic',
    effects: 'full',
    ...options,
  }
  let at = 0
  const moment = new Moments({
    now: () => new Date(2026, 0, 2, 23, 30),
    lastGreeting: () => new Date(2026, 0, 2).toDateString(),
    greet: () => {},
  })
  const director = new ActionDirector(moment)
  const brain = new MascotBrain({ autonomous: true, now: () => at / 1000 })
  brain.configure(loadout)
  brain.setPersonality(loadout.personality)
  brain.setEffectsEnabled(loadout.effects !== 'off')
  function send(event: MascotInputEvent) {
    if (brain.onInput(event)) director.input(event, at, loadout)
  }
  function tick(ms: number, reduced = false) {
    at += ms
    const snap = brain.update(0, moment.moving)
    director.resolve(snap, at, loadout, false, reduced, false)
    return snap
  }
  function type(count = 15, hold = false, zone: 'rightMid' | 'backspace' = 'rightMid') {
    for (let i = 0; i < count; i++) {
      send({ type: 'keyDown', zone })
      if (!hold || i < count - 1) send({ type: 'keyUp', zone })
      tick(90)
    }
  }
  return { brain, director, tick, send, type, skip: (ms: number) => { at += ms } }
}

it('长按退格跨过一次绘制间隔，松开不补演纠错或问号', () => {
  const { type, skip, send, tick, director } = replay()
  type(6, true, 'backspace')
  skip(400)
  send({ type: 'keyUp', zone: 'backspace' })
  expect(tick(0).work).toBeUndefined()
  expect(director.moment).toBeUndefined()
  tick(500)
  expect(director.moment).toBeUndefined()
})

it('失焦清键清掉待播的复制反馈，重新输入仍可触发', () => {
  const { send, tick, director } = replay()
  send({ type: 'keyDown', zone: 'leftBot', copier: true })
  send({ type: 'keyUp' })
  tick(480)
  expect(director.moment).toBeUndefined()
  send({ type: 'keyDown', zone: 'leftBot', copier: true })
  send({ type: 'keyUp', zone: 'leftBot' })
  tick(480)
  expect(director.moment?.kind).toBe('printer')
})

it('清键后迟到的抬起事件不打断新点播，新的按压依然能接管', () => {
  const { brain, send, tick } = replay()
  send({ type: 'keyDown', zone: 'leftMid' })
  send({ type: 'keyUp' })
  brain.preview('drink')
  const held = tick(700)
  send({ type: 'keyUp', zone: 'leftMid' })
  send({ type: 'mouseUp', button: 'left' })
  send({ type: 'mod', active: false })
  const next = tick(40)
  expect(next.pastime!.progress).toBeGreaterThan(held.pastime!.progress)
  expect(resolveIntent(next)).toEqual({ left: 'grip', right: 'grip', mouth: 'prop' })
  send({ type: 'mouseDown', button: 'left' })
  expect(resolveIntent(tick(0))).toEqual({ left: 'surface', right: 'surface', mouth: 'face' })
})

it.each([false, true])('长按、重复按键及鼠标按住期间不擦汗，左右镜像 %s', (right) => {
  const { type, tick, send, director } = replay({ controls: { ...controlDefaults, right } })
  type(15, true)
  tick(640)
  expect(tick(800).computer?.lit).toHaveLength(1)
  expect(director.action).toBe('input')
  expect(director.moment).toBeUndefined()
  send({ type: 'keyDown', zone: 'rightMid', repeat: true })
  expect(tick(60).strikeId).toBe(15)
  send({ type: 'keyUp', zone: 'rightMid' })
  send({ type: 'mouseDown', button: 'right' })
  type()
  tick(1200)
  expect(director.action).toBe('input')
  expect(director.moment).toBeUndefined()
  send({ type: 'mouseUp', button: 'right' })
  tick(1200)
  expect(director.moment).toBeUndefined()
})

it('火苗退场后擦汗，恢复输入在首帧让出爪位，之后不补播', () => {
  const { type, tick, send, director } = replay()
  type()
  expect(director.effort).toBeGreaterThan(0)
  tick(560)
  tick(790)
  expect(director.moment?.reach).toBe(1)
  expect(director.effort).toBe(0)
  send({ type: 'keyDown', zone: 'rightMid' })
  expect(tick(16).computer?.lit.length).toBeGreaterThan(0)
  expect(director.moment).toBeUndefined()
  send({ type: 'keyUp', zone: 'rightMid' })
  tick(800)
  expect(director.moment).toBeUndefined()
})

it.each([false, true])('擦汗使用键盘侧独立手掌，点击鼠标当帧归还双爪，换边 %s', right => {
  const { type, tick, send, director } = replay({ controls: { ...controlDefaults, right } })
  type()
  tick(560)
  const wipe = tick(790)
  expect(director.moment?.kind).toBe('wipe')
  expect(resolveIntent(wipe, director.moment)[right ? 'left' : 'right']).toBe('moment')
  send({ type: 'mouseDown', button: 'left' })
  const click = tick(0)
  expect(click.computer?.pressed).toBe(1)
  expect(director.moment).toBeUndefined()
  expect(resolveIntent(click, director.moment)).toMatchObject({ left: 'surface', right: 'surface' })
})

it('连续打字时摸头只改变表情，按键、连击和正在操作的手不被接管', () => {
  const { type, tick, send, brain, director } = replay()
  type(14)
  send({ type: 'keyDown', zone: 'rightMid' })
  brain.pet(0.8)
  const frame = tick(90)
  expect(frame.expression).toBe('happy')
  expect(frame.touch?.cuddle).toBe(0)
  expect(frame.computer?.contact).toBeGreaterThanOrEqual(0)
  expect(director.action).toBe('input')
  expect(director.effort).toBeGreaterThan(0)
  expect(resolveIntent(frame)).toMatchObject({ left: 'surface', right: 'surface' })
})

it('从躲藏恢复时按键当帧亮起，身体单独沿上次姿态回到桌前', () => {
  const { tick, send, brain, director } = replay()
  const old = { x: 0, y: 0.8, tilt: 0, squash: 0, lookX: 0, lookY: 0, leftEye: 1, rightEye: 1 }
  brain.preview('peekaboo')
  const hidden = tick(620)
  expect(resolveIntent(hidden).left).toBe('gesture')
  director.transition.apply(old)
  send({ type: 'keyDown', zone: 'rightMid' })
  const first = tick(16)
  expect(first.computer?.lit).toHaveLength(1)
  expect(first.cat.hide).toBe(0)
  expect(resolveIntent(first).right).toBe('surface')
  const emerging = { ...old, y: 0 }
  director.transition.apply(emerging)
  expect(emerging.y).toBeGreaterThan(0.7)
  tick(200)
  const back = { ...old, y: 0 }
  director.transition.apply(back)
  expect(back.y).toBe(0)
})

it('击掌和拖动取消尚未播放的擦汗', () => {
  const { brain, type, tick, director } = replay()
  type()
  brain.tapPlay(0.6)
  tick(640)
  expect(tick(670).cat.right).toBeGreaterThan(0)
  expect(director.action).toBe('interact')
  expect(director.moment).toBeUndefined()
  brain.setDragging(true)
  expect(tick(20).cat.right).toBe(0)
  expect(director.action).toBe('drag')
})

it('退格只有一次同向的歪头，日常彩蛋关闭也可保留键盘反馈', () => {
  const { type, tick, director } = replay({ controls: { ...controlDefaults, moments: false } })
  type(6, false, 'backspace')
  tick(290)
  tick(160)
  expect(director.moment?.kind).toBe('question')
  expect(director.head.tilt).toBeLessThan(-0.12)
  expect(director.head.tilt).toBeGreaterThanOrEqual(-0.21)
  expect(director.head.glance).toBeLessThan(0)
  tick(900)
  expect(director.head.glance).toBeLessThanOrEqual(0)
})

it('释放组合键不丢失复制反馈', () => {
  const { send, tick, director } = replay()
  send({ type: 'mod', active: true })
  send({ type: 'keyDown', zone: 'leftBot', copier: true })
  send({ type: 'keyUp', zone: 'leftBot' })
  send({ type: 'mod', active: false })
  tick(490)
  expect(director.moment?.kind).toBe('printer')
})

it('注视不重复驱动躲藏，即使关闭视线跟随仍可躲猫猫', () => {
  for (const follow of [true, false]) {
    const { brain, tick } = replay({ follow })
    brain.setPointer(0, -0.18, true)
    tick(10)
    tick(140)
    const frame = tick(450)
    expect(frame.cat.hide).toBeGreaterThan(0.95)
    if (frame.activity) expect(frame.activity).not.toHaveProperty('hide')
    expect(!!frame.activity).toBe(follow)
  }
})

it('关闭闲置自主动作阻止问候、哈欠、装扮彩蛋和睡眠', () => {
  const { tick, director } = replay({ autonomous: false, hat: 'wizard' })
  for (let i = 0; i < 130; i++) {
    const s = tick(1000)
    expect(s.surprise ?? s.pastime ?? director.moment).toBeUndefined()
    expect(s.expression).toBe('normal')
  }
})

it('45 秒后不启动新道具，进入睡眠才做梦，输入唤醒', () => {
  const { tick, director, send } = replay()
  for (let i = 1; i <= 118; i++) {
    const s = tick(1000)
    if (i >= 45) {
      expect(s.pastime ?? s.gesture ?? s.surprise).toBeUndefined()
      expect(s.expression).toBe(i < 90 ? 'drowsy' : 'sleep')
    }
  }
  expect(director.moment?.kind).toBe('dream')
  send({ type: 'mouseMove', nx: 1, ny: 1 })
  expect(tick(16).expression).toBe('wide')
  expect(director.moment).toBeUndefined()
})

it('安静、关闭特效或减少动态时保留落键并屏蔽额外表演', () => {
  for (const options of [{ activityLevel: 'quiet' }, { effects: 'off' }, {}] as const) {
    const { type, tick, director } = replay(options)
    type()
    const reduced = !Object.keys(options).length
    expect(tick(560, reduced).strikeId).toBe(15)
    tick(580, reduced)
    expect(director.moment).toBeUndefined()
    expect(director.effort).toBe(0)
  }
})

it('从上一帧接续，多次打断不跳回起点，减少动态时直接到位', () => {
  const transition = new PostureTransition()
  const move = (phase: string, now: number, y: number, immediate = false) => {
    transition.begin(phase, now, phase === 'peekaboo', immediate)
    const pose = { x: 0, y, tilt: 0, squash: 0, lookX: 0, lookY: 0, leftEye: 1, rightEye: 1 }
    transition.apply(pose)
    return pose.y
  }
  expect(move('peekaboo', 0, 1)).toBe(1)
  expect(move('input', 16, 0)).toBeGreaterThan(0.95)
  expect(move('input', 95, 0)).toBeCloseTo(0.5)
  expect(move('touch', 111, 1)).toBeLessThan(0.55)
  expect(move('touch', 320, 1)).toBe(1)
  expect(move('input', 336, 0, true)).toBe(0)
})

it('深夜哈欠闭眼张嘴，鼠标按下立即收爪，睡醒时键帽先亮再睁眼', () => {
  const { tick, director, send } = replay()
  tick(30000)
  const yawn = tick(1200)
  expect(director.moment).toMatchObject({ kind: 'yawn', reach: 1, mouth: 1, blink: 1 })
  expect(resolveIntent(yawn, director.moment).mouth).toBe('moment')
  send({ type: 'mouseDown', button: 'left' })
  const interrupted = tick(16)
  expect(director.moment).toBeUndefined()
  expect(resolveIntent(interrupted)).toEqual({ left: 'surface', right: 'surface', mouth: 'face' })
  send({ type: 'mouseUp', button: 'left' })
  tick(118000)
  expect(tick(1200).expression).toBe('sleep')
  expect(director.moment?.kind).toBe('dream')
  const eyes = () => {
    const open = 1 - director.head.blink
    const pose = { x: 0, y: 0, tilt: 0, squash: 0, lookX: 0, lookY: 0, leftEye: open, rightEye: open }
    director.transition.apply(pose)
    return pose.leftEye
  }
  expect(eyes()).toBe(0)
  send({ type: 'keyDown', zone: 'rightMid' })
  expect(tick(16).computer?.lit).toHaveLength(1)
  expect(director.moment).toBeUndefined()
  expect(eyes()).toBeLessThan(0.1)
  tick(200)
  expect(eyes()).toBe(1)
})

it('摸头未结束时即使光标停在头顶也不再触发第二个躲藏动作', () => {
  const { brain, tick } = replay({ personality: 'aloof' })
  brain.pet(1)
  brain.setPointer(0, -0.18, true)
  tick(20)
  tick(340)
  const frame = tick(285)
  expect(frame.touch).toBeDefined()
  expect(frame.reaction).toBeUndefined()
  expect(frame.activity).toBeNull()
})

it('换装彩蛋与自动表演服从安静模式，手动点播仍可用', () => {
  const { brain, tick } = replay({ activityLevel: 'quiet', hat: 'wizard' })
  for (let i = 0; i < 44; i++) {
    const s = tick(1000)
    expect(s.reaction ?? s.surprise ?? s.pastime).toBeUndefined()
  }
  brain.preview('read')
  expect(tick(640).pastime?.kind).toBe('read')
})
