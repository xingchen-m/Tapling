import { expect, it } from 'vitest'
import { caps, capIndex, zoneCap } from '../../../engine/input/keys'
import { controlDefaults } from '../../../storage/controls'
import { MascotBrain } from '../brain'
import { interactionDefaults } from '../options'
import { board, hitComputer, layout, mouseButtons, mouseTarget } from './computer'
import { mouseButtonAt } from '../standard/devices'
import { mouseArm } from '../standard/mouse'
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

it('连续修饰键状态只维持一份匿名按压，最后一次松开时键帽与动作都恢复', () => {
  const brain = setup()
  for (const active of [true, true, true]) {
    brain.onInput({ type: 'mod', active })
    brain.update(0.05)
  }
  const held = brain.snapshot()
  expect(held.mod).toBe(true)
  expect(held.computer!.contact).toBe(zoneCap('mod'))
  expect(held.computer!.stamps).toHaveLength(1)
  brain.onInput({ type: 'mod', active: false })
  expect(brain.update(0.3)).toMatchObject({ mod: false, computer: { contact: -1, lit: [] } })
})

it('修饰键状态不会挤走最新按下的普通键，也不会释放同名精确键帽', () => {
  const board = new Computer()
  const shift = zoneCap('mod')
  board.input({ type: 'keyDown', zone: 'mod', capX: shift }, 0)
  board.input({ type: 'mod', active: true }, 0.1)
  board.input({ ...down, capX: a }, 0.2)
  board.input({ type: 'mod', active: true }, 0.3)
  expect(board.frame(0.31).contact).toBe(a)
  board.input({ type: 'mod', active: false }, 0.4)
  board.input({ ...up, capX: a }, 0.5)
  board.advance(0.8, 0.3)
  expect(board.frame(0.8).lit).toEqual([{ index: shift, pressure: 1, exact: true }])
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
  expect(f.contact).toBe(d)
  expect(f.contact).toEqual(start.computer!.contact)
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
  const target = mouseTarget(f, false)
  const arm = mouseArm(target.fx, target.fy)
  const center = mouseTarget(f, true)
  expect(target.fx).toBeLessThan(center.fx)
  expect(center).toEqual({ kind: 'mouse', fx: 0.5, fy: 0.5 })
  expect(arm.x).toBeLessThan(mouseArm(center.fx, center.fy).x)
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

it('松键后落爪退回上一个仍按住的键，长按自动重复不改变顺序', () => {
  const computer = new Computer()
  computer.input({ ...down, capX: a }, 0)
  computer.input({ ...down, capX: d }, 0.1)
  computer.input({ ...down, capX: a, repeat: true }, 0.2)
  expect(computer.frame(0.21).contact).toBe(d)
  expect(computer.frame(0.21).lit.map(k => k.index)).toEqual([a, d])
  computer.input({ ...up, capX: d }, 0.25)
  expect(computer.frame(0.26).contact).toBe(a)
  computer.input({ ...up, capX: a }, 0.3)
  expect(computer.frame(0.31).contact).toBe(-1)
})

it.each([false, true])('全键盘键帽朝向猫咪，每一键都能按原图命中，鼠标在右侧 %s', right => {
  const pos = layout(mouseArm(0.5, 0.5), right)
  for (const [index, point] of pos.keyboard.keys.entries()) {
    expect(hitComputer(pos, point.x, point.y)?.device).toBe(index)
    expect(point.x).toBeGreaterThan(0)
    expect(point.x).toBeLessThan(612)
    expect(point.y).toBeLessThan(352)
    expect(point.hand.kind).toBe('strike')
    if (point.hand.kind === 'strike') {
      if (point.x >= 346 && point.x <= 505) expect(point.hand.x).toBe(point.x)
      if (point.y >= 238 && point.y <= 323) expect(point.hand.y).toBe(point.y)
      expect(point.hand.x).toBeGreaterThanOrEqual(346)
      expect(point.hand.x).toBeLessThanOrEqual(505)
      expect(point.hand.y).toBeGreaterThanOrEqual(238)
      expect(point.hand.y).toBeLessThanOrEqual(323)
    }
  }
  const key = (code: string) => pos.keyboard.keys[capIndex(code)!]
  const screenX = (code: string) => right ? 612 - key(code).x : key(code).x
  expect(screenX('Escape')).toBeGreaterThan(screenX('Backspace'))
  expect(key('Escape').y).toBeGreaterThan(key('Space').y)
  expect(hitComputer(pos, 0, 0)).toBeUndefined()
  expect(pos.keyboard.keys.length).toBe(caps.length)
})

it.each([false, true])('鼠标全行程与键盘分离，三个按键和滚轮命中共用坐标，鼠标在右侧 %s', right => {
  const computer = new Computer()
  computer.configure({ ...controlDefaults, right, travel: 100 })
  let gap = Infinity
  for (const nx of [-1, 0, 1]) for (const ny of [-1, 0, 1]) {
    computer.input({ type: 'mouseMove', nx, ny, positioned: true }, 0)
    const { fx, fy } = mouseTarget(computer.frame(0), false)
    const pos = layout(mouseArm(fx, fy), right)
    const corner = pos.keyboard.mat.project(right ? 0 : board.w, 0)
    const center = pos.mouse.project(0, 0)
    gap = Math.min(gap, corner.x - center.x - 42)
    for (const button of ['left', 'middle', 'right'] as const) {
      const p = pos.mouse.project(mouseButtons[button], 18)
      expect(hitComputer(pos, p.x, p.y)?.device).toBe(button)
    }
  }
  expect(gap).toBeGreaterThan(0)
})

it.each([false, true])('经典鼠标换边后左右键同步换位，滚轮整段命中中键，鼠标在右侧 %s', right => {
  expect(mouseButtonAt(52, 68, right)).toBe(right ? 'right' : 'left')
  expect(mouseButtonAt(32, 46, right)).toBe(right ? 'left' : 'right')
  for (const [x, y] of [[28, 72], [37, 60], [46, 49]]) expect(mouseButtonAt(x, y, right)).toBe('middle')
})

it('连击中各特效独立开关，开启不重播，仍保留物理按压', () => {
  const c = new Computer()
  c.input({ ...down, capX: a }, 0)
  c.input({ type: 'mouseDown', button: 'left' }, 0)
  c.input({ type: 'wheel', dy: 1 }, 0)
  c.configure({ ...controlDefaults, bubbles: false, ripple: false, scroll: false, ring: false })
  c.input({ ...down, capX: d }, 0.01)
  c.input({ type: 'mouseDown', button: 'middle' }, 0.01)
  c.configure(controlDefaults)
  expect(c.frame(0.01)).toMatchObject({
    contact: d, pressed: 3, wheel: 0, stamps: [], flashAge: Infinity, clickAge: Infinity, sparkAge: 0,
  })
  c.configure({ ...controlDefaults, sparks: false })
  c.input({ ...down, capX: a }, 0.02)
  c.configure(controlDefaults)
  expect(c.frame(0.02)).toMatchObject({ contact: a, flashAge: 0, sparkAge: Infinity })
})

it('清空键盘保留鼠标按压与光环，停滚后去掉滚轮标记', () => {
  const c = new Computer()
  c.input(down, 0)
  c.input({ type: 'mouseDown', button: 'right' }, 0)
  c.input({ type: 'wheel', dy: -1 }, 0)
  c.input({ type: 'keyUp' }, 0.01)
  expect(c.frame(0.02)).toMatchObject({ contact: -1, lit: [], pressed: 4, clickAge: 0.02 })
  c.advance(0.5, 0.5)
  expect(c.frame(0.5)).toMatchObject({ pressed: 4, wheel: 0 })
})
