import { expect, it } from 'vitest'
import { MascotBrain } from '../brain'
import { interactionDefaults } from '../options'
import { Surprises } from './surprises'
import { WorkRhythm } from './working'
import { resolveIntent } from './intent'
import { planProps } from '../standard/props'

it.each(['read', 'drink', 'play', 'snack', 'draw', 'game'] as const)(
  '从 %s 收起道具时第一下仍要落键',
  (kind) => {
    const brain = new MascotBrain()
    brain.configure({ ...interactionDefaults, desk: 'computer' })
    brain.preview(kind)
    const start = brain.update(0.6)
    expect(start.pastime?.kind).toBe(kind)
    expect(resolveIntent(start)).toEqual({
      left: 'grip', right: 'grip', mouth: kind === 'drink' || kind === 'snack' ? 'prop' : 'face',
    })
    brain.onInput({ type: 'keyDown', zone: 'leftMid' })
    const frame = brain.update(0.01)
    expect(frame.pastime?.returning).toBe(true)
    expect(frame.expression).toBe('wide')
    expect(frame.strikeId).toBe(1)
    expect(frame.computer?.lit).toHaveLength(1)
    expect(resolveIntent(frame)).toEqual({ left: 'surface', right: 'surface', mouth: 'face' })
    expect(start.pastime?.returning).toBeUndefined()
    expect(brain.update(0.28).pastime).toBeUndefined()
  },
)

it('快速切换点播后立即打断，不会复现未开始的道具，拖动期间不绘退场道具', () => {
  const brain = new MascotBrain()
  brain.preview('read')
  expect(brain.update(0.8).pastime?.kind).toBe('read')
  brain.preview('snack')
  brain.onInput({ type: 'keyDown', zone: 'leftMid' })
  expect(brain.update(0.01).pastime).toBeUndefined()
  brain.onInput({ type: 'keyUp', zone: 'leftMid' })
  brain.preview('drink')
  expect(brain.update(0.7).pastime?.kind).toBe('drink')
  brain.setDragging(true, -1, 1)
  const drag = brain.update(0.01)
  expect(drag.pastime).toBeUndefined()
  expect(resolveIntent(drag)).toMatchObject({ left: 'drag', right: 'drag' })
  brain.setDragging(false)
  expect(brain.update(0.1).pastime).toBeUndefined()
})

it('连续输入只触发一次道具退场，冻结握持动作进度且不会重新抢回手掌', () => {
  const brain = new MascotBrain()
  brain.preview('drink')
  const initial = brain.update(2).pastime!
  let amount = initial.amount
  for (let i = 0; i < 4; i++) {
    brain.onInput({ type: 'keyDown', zone: 'rightTop' })
    brain.onInput({ type: 'keyUp', zone: 'rightTop' })
    const frame = brain.update(0.06)
    expect(frame.pastime).toMatchObject({ progress: initial.progress, returning: true })
    expect(frame.pastime!.amount).toBeLessThan(amount)
    amount = frame.pastime!.amount
    expect(resolveIntent(frame).right).toBe('surface')
  }
  expect(brain.update(0.06).pastime).toBeUndefined()
})

it('捧咖啡时两爪相对位置不变，回到桌沿后恢复原位', () => {
  const at = (progress: number) => planProps({ kind: 'drink', progress, amount: 1 })
  const rest = at(0)
  const lifted = at(0.34)
  expect(at(1).left).toEqual(rest.left)
  expect(at(1).right).toEqual(rest.right)
  for (const side of ['left', 'right'] as const) {
    expect(lifted[side].x - rest[side].x).toBe(-13)
    expect(lifted[side].y - rest[side].y).toBe(-48)
    expect(lifted[side].turn).toBeCloseTo(0)
  }
  expect(lifted.left.x).toBe(245)
  expect(lifted.right.x).toBe(308)
})

it.each(['drink', 'snack'] as const)('%s 的咬合与眨眼节拍，打断立即让回表情', kind => {
  const at = (t: number, returning = false) => planProps({ kind, progress: t / 5, amount: 1, returning })
  const open = kind === 'drink' ? [1.7, 2.85] : [1.15, 2.1, 3.1]
  const closed = kind === 'drink' ? [0, 2.3, 4.6] : [0, 1.7, 2.6, 4.6]
  for (const t of open) {
    expect(at(t).mouth).toBe(1)
    expect(at(t, true).mouth).toBe(0)
  }
  for (const t of closed) expect(at(t).mouth).toBe(0)
  const blink = kind === 'drink' ? 1.8 : 1.45
  expect(at(blink).blink).toBe(1)
  expect(at(blink, true).blink).toBe(0)
})

it('输入节奏触发短暂停顿、连续退格和长时间工作后的休息', () => {
  const work = new WorkRhythm()
  for (let i = 0; i < 4; i++) work.strike(i * 0.1, 'rightTop')
  expect(work.sample(1.6, 1.3, 10)?.glance).toBeGreaterThan(0)
  for (let i = 0; i < 3; i++) work.strike(2 + i * 0.1, 'backspace')
  expect(work.sample(2.5, 0.3, 10)?.glance).toBeLessThan(0)
  for (let i = 0; i < 50; i++) work.strike(3 + i, 'rightTop')
  work.sample(54.1, 2.1, 10)
  expect(work.sample(55, 3, 10)?.blink).toBeGreaterThan(0.9)
})

it('连续抚摸逐渐蹭手，摸鼻子有独立反馈，键盘可立即打断', () => {
  const brain = new MascotBrain()
  for (let i = 0; i < 3; i++) {
    brain.pet(0.8, 'cheek', -1)
    const touch = brain.update(0.25).touch!
    expect(touch.lean).toBeLessThan(0)
    expect(touch.cuddle > 0).toBe(i === 2)
  }
  brain.pet(0.8, 'nose')
  expect(brain.update(0.25).expression).toBe('wide')
  brain.onInput({ type: 'keyDown', zone: 'rightTop' })
  expect(brain.update(0.02).touch).toBeUndefined()
})

it('左右爪分别回应击掌，释放鼠标不会打断', () => {
  const brain = new MascotBrain()
  for (const x of [-0.5, 0.5]) {
    brain.tapPlay(x)
    brain.onInput({ type: 'mouseUp', button: 'left' })
    const pose = brain.update(0.6).cat
    expect(pose.left > pose.right).toBe(x < 0)
  }
})

it('八个装扮彩蛋都有触发间隔、冷却和中断', () => {
  for (const [hat, kind] of [
    ['box', 'peek'],
    ['crown', 'bow'],
    ['headphones', 'dance'],
    ['frog', 'hop'],
    ['wizard', 'fish'],
    ['caishen', 'fortune'],
    ['sleepcap', 'pillow'],
    ['none', 'shades'],
  ] as const) {
    const surprise = new Surprises()
    surprise.configure(hat, 'shades')
    const tryAt = (time: number) => surprise.sample(time, 8, 'curious', () => 0)
    expect(tryAt(8)?.kind).toBe(kind)
    expect(tryAt(9)?.weight).toBe(1)
    surprise.stop()
    expect(tryAt(24)).toBeUndefined()
    expect(tryAt(109)?.kind).toBe(kind)
    expect(tryAt(112)).toBeUndefined()
  }
})
