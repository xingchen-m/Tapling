import { expect, it } from 'vitest'
import { capIndex } from '../../../engine/input/keys'
import { controlDefaults } from '../../../storage/controls'
import { MascotBrain } from '../brain'
import { interactionDefaults } from '../options'
import { keyboardFor } from './computer'
import { Computer } from './controller'

const esc = capIndex('Escape')!
const s = capIndex('KeyS')!
const down = { type: 'keyDown', zone: 'leftTop', capX: esc } as const
const up = { ...down, type: 'keyUp' } as const
const target = keyboardFor(false).keys[esc]

it('点击 Esc 当帧点亮，快速松开也会拍到真实键心，随后收回', () => {
  const brain = new MascotBrain()
  brain.configure({ ...interactionDefaults, desk: 'rose' })
  brain.tapPlay(0, esc)
  const start = brain.snapshot().computer!
  expect(start.lit[0]).toEqual({ index: esc, pressure: 1, exact: true })
  expect(start.reach?.progress).toBe(0)
  expect(brain.update(0.11).computer?.reach).toMatchObject({ progress: 1, x: target.x, y: target.y, paw: true })
  expect(brain.update(0.09).computer?.reach?.returning).toBe(true)
  expect(brain.update(0.11).computer?.reach).toBeUndefined()
  expect(start.reach?.progress).toBe(0)
})

it('长按自动重复不重拍，组合键立即接管，松开后回到仍按住的键', () => {
  const board = new Computer(true)
  board.input(down, 0)
  board.input({ ...down, repeat: true }, 0.32)
  expect(board.frame(0.33).reach?.progress).toBe(1)
  expect(board.frame(0.33).stamps).toHaveLength(1)
  board.input({ ...down, capX: s, zone: 'leftMid' }, 0.4)
  expect(board.frame(0.41)).toMatchObject({ contact: s, reach: { paw: false } })
  board.input({ ...up, capX: s, zone: 'leftMid' }, 0.44)
  expect(board.frame(0.55)).toMatchObject({ contact: esc, reach: { progress: 1, paw: true } })
  board.input({ type: 'keyUp' }, 0.56)
  expect(board.frame(0.57).reach).toBeUndefined()
})

it('经典桌、匿名分区和常规键不用弯腰，左右工位按真实坐标区分远近', () => {
  const classic = new Computer()
  classic.input(down, 0)
  expect(classic.frame(0.12).reach).toBeUndefined()
  const board = new Computer(true)
  board.input({ type: 'keyDown', zone: 'mod' }, 0)
  expect(board.frame(0.12).reach).toBeUndefined()
  board.input({ ...down, capX: s, zone: 'leftMid' }, 0.2)
  expect(board.frame(0.31).reach).toBeUndefined()
  board.input(down, 0.4)
  board.configure({ ...controlDefaults, right: true })
  expect(board.frame(0.45).reach).toBeUndefined()
  board.input({ ...down, capX: capIndex('Backspace'), zone: 'backspace' }, 0.5)
  expect(board.frame(0.61).reach?.x).toBeGreaterThan(505)
})

it('减少动态、拖动、切桌和失焦清理探身，关粒子仍能落爪', () => {
  const brain = new MascotBrain()
  brain.configure({ ...interactionDefaults, desk: 'gaming' })
  brain.setEffectsEnabled(false)
  brain.onInput(down)
  const frame = brain.update(0.12).computer!
  expect(frame.reach?.progress).toBe(1)
  expect(frame.stamps).toHaveLength(0)
  brain.setMotionEnabled(false)
  brain.setMotionEnabled(true)
  expect(brain.snapshot().computer?.reach).toBeUndefined()
  brain.onInput(up)
  brain.onInput(down)
  brain.setDragging(true)
  brain.setDragging(false)
  expect(brain.snapshot().computer?.reach).toBeUndefined()
  brain.releaseInput()
  expect(brain.snapshot().computer?.contact).toBe(-1)
  brain.tapPlay(0, esc)
  brain.configure({ ...interactionDefaults, desk: 'computer' })
  expect(brain.snapshot().computer?.reach).toBeUndefined()
})
