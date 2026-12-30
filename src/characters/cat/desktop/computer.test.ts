import { expect, it } from 'vitest'
import { caps, capIndex, zoneCap } from '../../../engine/input/keys'
import { controlDefaults } from '../../../storage/controls'
import { MascotBrain } from '../brain'
import { interactionDefaults } from '../options'
import { layout, hitComputer } from './computer'
import { Computer } from './controller'

const down = { type: 'keyDown', zone: 'leftMid' } as const
const up = { type: 'keyUp', zone: 'leftMid' } as const
const d = capIndex('KeyD')!
const a = capIndex('KeyA')!
function setup() {
  const brain = new MascotBrain()
  brain.configure({ ...interactionDefaults, desk: 'computer', controls: controlDefaults })
  return brain
}

it('分区响应匿名，同区两个键先松一个仍保持按下，超时释放', () => {
  const board = new Computer()
  board.input(down, 0)
  board.input(down, 0.1)
  board.input(up, 0.2)
  board.advance(1, 1)
  const f = board.frame(0.25)
  expect(f.stamps.map((stamp) => stamp.label)).toEqual(['•', '•'])
  expect(board.frame(1).lit).toEqual([{ index: zoneCap('leftMid'), pressure: 1, exact: false }])
  board.advance(9, 8)
  expect(board.frame(9).lit).toEqual([])
})

it('多键按下独立抬起，自动重复不增加连击或浮字，长按时爪尖不漂移', () => {
  const brain = setup()
  brain.onInput({ ...down, capX: a })
  brain.onInput({ ...down, capX: d })
  brain.onInput({ ...down, capX: d, repeat: true })
  const start = brain.update(0.05)
  expect(start.computer!.stamps.map((s) => s.label)).toEqual(['D', 'A'])
  expect(start.strikeId).toBe(2)
  brain.onInput({ ...up, capX: a })
  const f = brain.update(1).computer!
  expect(f.lit.map((k) => k.index)).toEqual([d])
  expect(layout(f, false).paws.right.x).toEqual(layout(start.computer!, false).paws.right.x)
  brain.onInput({ ...up, capX: d })
  expect(brain.update(0.3).computer!.lit).toEqual([])
  expect(start.computer!.lit).toHaveLength(2)
})

it('高速连按最多四个浮字，停手清空，不重播上次按键', () => {
  const brain = setup()
  for (let i = 0; i < 100; i++) brain.tapPlay(0, d)
  expect(brain.snapshot().computer!.stamps).toHaveLength(4)
  expect(brain.update(0.8).computer!.stamps).toHaveLength(0)
  brain.tapPlay(0, d)
  brain.releaseInput()
  expect(brain.snapshot().computer).toMatchObject({ pressed: 0, lit: [], stamps: [] })
})

it.each(['effects', 'motion'])('关闭 %s 后仍能看到瞬时点击的物理按压，恢复后没有积压特效', (mode) => {
  const brain = setup()
  function toggle(on: boolean) {
    if (mode === 'effects') brain.setEffectsEnabled(on)
    else brain.setMotionEnabled(on)
  }
  toggle(false)
  brain.tapPlay(0, d)
  brain.tapPlay(0, 'right')
  toggle(true)
  const f = brain.update(0.03).computer!
  expect(f).toMatchObject({ pressed: 4, stamps: [], clickAge: Infinity, flashAge: Infinity })
  expect(f.lit[0].pressure).toBe(1)
  expect(brain.update(0.3).computer).toMatchObject({ pressed: 0, lit: [] })
})

it('鼠标跟随限幅、平滑回中，换边后命中区和爪子保持一致', () => {
  const board = new Computer()
  board.configure({ ...controlDefaults, travel: 50, right: true })
  board.input({ type: 'mouseMove', nx: 3, ny: -4 }, 0)
  board.input({ type: 'wheel', dy: -1 }, 0)
  board.advance(0.2, 0.2)
  const f = board.frame(0.2)
  expect(f.x).toBeCloseTo(0.5, 1)
  expect(f.y).toBeCloseTo(-0.5, 1)
  expect(f.wheel).toBeLessThan(0)
  const pos = layout(f, false)
  expect(pos.mx).toBe(pos.paws.right.x)
  expect(pos.mx).toBeGreaterThan(layout(f, true).mx)
  expect(hitComputer(pos, pos.mx - 0.1, pos.my)).toBe('left')
  expect(hitComputer(pos, pos.mx, pos.my)).toBe('middle')
  expect(hitComputer(pos, pos.mx + 0.1, pos.my)).toBe('right')
  expect(hitComputer(pos, pos.bx + 1.033, pos.by + 0.253)).toBe(d)
  board.advance(2, 1.8)
  expect(board.frame(2).x).toBeCloseTo(0)
})

it('关闭响应释放旧状态，忽略相应设备输入且不唤醒画面', () => {
  const brain = setup()
  brain.onInput(down)
  brain.onInput({ type: 'mouseDown', button: 'middle' })
  brain.configure({
    ...interactionDefaults,
    desk: 'computer',
    controls: { ...controlDefaults, keyboard: false, mouse: false },
  })
  brain.update(2)
  expect(brain.onInput(down)).toBe(false)
  expect(brain.onInput({ type: 'mouseMove', nx: 1, ny: 0 })).toBe(false)
  expect(brain.snapshot()).toMatchObject({ idleSeconds: 2, computer: { pressed: 0, lit: [], stamps: [] } })
})

it.each([true, false])('鼠标换边后键盘爪标记跟随键盘，鼠标在右侧 %s', (right) => {
  const board = new Computer()
  board.configure({ ...controlDefaults, right })
  for (const reduced of [false, true]) {
    const { paws } = layout(board.frame(0), reduced)
    expect(paws[right ? 'left' : 'right']).toHaveProperty('keyboard', true)
    expect(paws[right ? 'right' : 'left']).not.toHaveProperty('keyboard')
  }
})

it.each([false, true])('键盘朝向猫咪，换边后键帽、点击和伸爪方向一致，鼠标在右侧 %s', (right) => {
  const board = new Computer()
  board.configure({ ...controlDefaults, right })
  const frame = board.frame(0)
  const pos = layout(frame, false)
  caps.forEach((cap, index) => {
    const x = pos.bx + 1.54 - (0.033 + cap.x * (1.54 - 0.066) / 14)
    const y = pos.by + 0.494 - (0.03 + cap.y * (0.494 - 0.072) / 5)
    expect(hitComputer(pos, x, y)).toBe(index)
  })
  const paw = (code: string) =>
    layout({ ...frame, last: capIndex(code)!, keyAge: 0 }, false).paws[right ? 'left' : 'right']
  expect(paw('Escape').x).toBeGreaterThan(paw('Backspace').x)
  expect(paw('Escape').y).toBeGreaterThan(paw('Space').y)
})

it.each([false, true])('鼠标与键盘间距紧凑且满行程不重叠，鼠标在右侧 %s', (right) => {
  const board = new Computer()
  board.configure({ ...controlDefaults, right, travel: 100 })
  const rest = layout(board.frame(0), false)
  const restGap = right ? rest.mx - 0.18 - (rest.bx + 1.54) : rest.bx - (rest.mx + 0.18)
  expect(restGap).toBeGreaterThan(0.08)
  expect(restGap).toBeLessThanOrEqual(0.14)

  board.input({ type: 'mouseMove', nx: right ? -1 : 1, ny: 0 }, 0)
  board.advance(2, 2)
  const inward = layout(board.frame(2), false)
  const inwardGap = right ? inward.mx - 0.18 - (inward.bx + 1.54) : inward.bx - (inward.mx + 0.18)
  expect(inwardGap).toBeGreaterThan(0)
})
