import { expect, it } from 'vitest'
import { MascotBrain } from '../brain'
import { interactionDefaults } from '../options'
import { playPose } from '../anatomy/paws'
import { Computer } from '../desktop/controller'
import { panel, zoneX } from './deck'
import { variantSurface } from './variants'

const instruments = ['piano', 'rgb', 'hacker'] as const
type Device = typeof instruments[number] | 'dj' | 'arcade' | 'mahjong'
const idle = new Computer().frame(0)
function setup(desk: Device) {
  const brain = new MascotBrain()
  brain.configure({ ...interactionDefaults, desk })
  return {
    brain,
    frame: () => variantSurface({
      desk, device: idle, play: playPose(brain.snapshot(), false),
      heat: 0, dark: false, alpha: 1, reduced: false,
    }),
  }
}

it.each(instruments)('%s 在面板局部点击时按下对应分区，左右手各自只负责半边', desk => {
  for (let key = 0; key < 14; key++) {
    const { brain, frame } = setup(desk)
    const p = panel.project(11 + (key + 0.5) * 508 / 14, 50)
    const hit = frame().hit(p.x, p.y)!
    expect(hit.nx).toBe(zoneX(key))
    brain.tapPlay(hit.nx!, undefined, true)
    expect(brain.snapshot().pianoKey).toBe(key)
    const after = frame()
    expect(after.left.kind).toBe(key < 7 ? 'strike' : 'up')
    expect(after.right.kind).toBe(key >= 7 ? 'strike' : 'up')
    expect(after.hit(0, 0)).toBeUndefined()
  }
})

it.each([...instruments, 'arcade'] as const)('%s 双手分区的按住、叠键和松键回退相互独立', desk => {
  const { brain, frame } = setup(desk)
  brain.onInput({ type: 'keyDown', zone: 'leftTop' })
  const a = frame()
  expect(a.left.kind).toBe('strike')
  expect(a.right.kind).toBe('up')
  brain.onInput({ type: 'keyDown', zone: 'rightMid' })
  const b = frame()
  expect(b.left).toEqual(a.left)
  expect(b.right.kind).toBe('strike')
  brain.update(0.12)
  brain.onInput({ type: 'keyDown', zone: 'leftBot' })
  brain.update(0.05)
  expect(frame().left).not.toEqual(a.left)
  brain.onInput({ type: 'keyUp', zone: 'leftBot' })
  expect(frame().left).toEqual(a.left)
  expect(frame().right).toEqual(b.right)
  brain.onInput({ type: 'keyUp', zone: 'leftTop' })
  brain.update(0.05)
  expect(frame().left.kind).toBe('up')
  expect(frame().right).toEqual(b.right)
})

it('街机的六个按钮独立响应，命中位置与按压位置一致', () => {
  for (const [index, key] of [1, 3, 5, 8, 10, 12].entries()) {
    const { brain, frame } = setup('arcade')
    const p = panel.project((index < 3 ? 126 : 404) + (index % 3 - 1) * 65, 36)
    const hit = frame().hit(p.x, p.y)!
    expect(hit.nx).toBe(zoneX(key))
    brain.tapPlay(hit.nx!, undefined, true)
    const target = key < 7 ? frame().left : frame().right
    if (target.kind !== 'strike') throw new Error('未拍下对应的街机按钮')
    expect(frame().hit(target.x, target.y)?.nx).toBe(hit.nx)
  }
})

it.each(['dj', 'mahjong'] as const)('%s 双爪静置在面板上，按压左手时右手不移动', desk => {
  const { brain, frame } = setup(desk)
  const initial = frame()
  expect(initial.left.kind).toBe('strike')
  expect(initial.right.kind).toBe('strike')
  brain.onInput({ type: 'mouseDown', button: 'left' })
  expect(frame().left).not.toEqual(initial.left)
  expect(frame().right).toEqual(initial.right)
})
