import { expect, it } from 'vitest'
import { MascotBrain } from '../brain'
import { interactionDefaults } from '../options'
import { Surprises } from './surprises'
import { WorkRhythm } from './working'

it.each(['read', 'drink', 'play', 'snack', 'draw', 'game'] as const)(
  '从 %s 收起道具时第一下仍要落键',
  (kind) => {
    const brain = new MascotBrain()
    brain.configure({ ...interactionDefaults, desk: 'computer' })
    brain.preview(kind)
    expect(brain.update(0.6).pastime?.kind).toBe(kind)
    brain.onInput({ type: 'keyDown', zone: 'leftMid' })
    const frame = brain.update(0.01)
    expect(frame.pastime?.returning).toBe(true)
    expect(frame.expression).toBe('wide')
    expect(frame.strikeId).toBe(1)
    expect(frame.computer?.lit).toHaveLength(1)
    expect(brain.update(0.28).pastime).toBeUndefined()
  },
)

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
