import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { caps } from '../../../engine/input/keys'
import type { Point } from '../../../shared/types'
import { layout } from '../desktop/computer'
import { Computer } from '../desktop/controller'
import { deskArms } from './arms'
import { bareCheek, cappedCheek, rightCheek } from './cheeks'

// 只检验送入 Canvas 的控制点。路径光栅化与命中由浏览器负责。
beforeAll(() => {
  vi.stubGlobal(
    'Path2D',
    class {
      moveTo() {}
      bezierCurveTo() {}
    },
  )
})
afterAll(() => vi.unstubAllGlobals())

function posture(tilt = 0) {
  const a = Math.cos(tilt)
  const b = Math.sin(tilt)
  return {
    a,
    b,
    c: -b,
    d: a,
    e: 0,
    f: 0,
    transformPoint: ({ x, y }: Point) => ({ x: a * x - b * y, y: b * x + a * y }),
  } as DOMMatrix
}

const idle = new Computer().frame(0)
function station(right: boolean, last = idle.last, keyAge = Infinity) {
  return layout(
    {
      ...idle,
      settings: { ...idle.settings, right },
      x: right ? 1 : -1,
      y: -1,
      last,
      keyAge,
      lit: keyAge < 0.1 ? [{ index: last, pressure: 1, exact: true }] : [],
    },
    false,
  )
}

it.each([true, false])('鼠标移到上角时肩根沿实际颊线向下延伸，戴帽 %s', (hat) => {
  for (const right of [true, false]) {
    const cheek = right ? rightCheek : hat ? cappedCheek : bareCheek
    const pose = posture(right ? 0.12 : -0.12)
    const { paws, mx } = station(right)
    const arm = deskArms(paws, pose, 0, undefined, hat)[right ? 'right' : 'left']
    const [shoulder, control] = arm.path
    expect(arm.palm.x).toBe(mx)
    expect(control.y).toBeGreaterThan(shoulder.y)
    // 逆转倾角，在颊线上独立查找同高度的点，并校验位置和切线。
    const undo = posture(right ? -0.12 : 0.12)
    const start = undo.transformPoint(shoulder)
    const next = undo.transformPoint(control)
    let low = -0.2,
      high = 0.3
    for (let i = 0; i < 32; i++) {
      const mid = (low + high) / 2
      if (cheek.sample(mid).y < start.y) low = mid
      else high = mid
    }
    const expected = cheek.sample(high)
    expect(start.x).toBeCloseTo(expected.x, 7)
    expect(start.y).toBeCloseTo(expected.y, 7)
    expect((next.x - start.x) / (next.y - start.y)).toBeCloseTo(expected.slope, 7)
  }
})

it.each([false, true])('全键盘按下和回弹时掌宽、落点和腕口切线连续，鼠标在右侧 %s', (right) => {
  const side = right ? 'left' : 'right'
  const pose = posture()
  for (let i = 0; i < caps.length; i++) {
    for (const age of [0.08, 0.24, 0.32, 0.48]) {
      const { paws } = station(right, i, age)
      const target = paws[side].x
      const { path, palm, rx } = deskArms(paws, pose, 0)[side]
      expect(palm.x).toBe(target)
      expect(path[1].y).toBeGreaterThan(path[0].y)
      expect(Math.hypot(path[3].x - path[9].x, path[3].y - path[9].y)).toBeCloseTo(2 * rx, 8)
      for (const j of [3, 6, 9]) {
        const a = path[j - 1],
          b = path[j],
          c = path[j + 1]
        const dx = b.x - a.x,
          dy = b.y - a.y
        expect(dx * (c.y - b.y) - dy * (c.x - b.x)).toBeCloseTo(0, 8)
        expect(dx * (c.x - b.x) + dy * (c.y - b.y)).toBeGreaterThan(0)
      }
    }
  }
})

it.each([false, true])('从远端键位翻掌时腕口不会缩成一条线，鼠标在右侧 %s', (right) => {
  const side = right ? 'left' : 'right'
  const pose = posture()
  for (let i = 0; i <= 40; i++) {
    const { paws } = station(right, right ? 0 : caps.length - 1, 0.06)
    const lift = i / 40
    const cat = { left: lift, right: lift, hide: 0, sway: 0 }
    const { path, rx } = deskArms(paws, pose, 0, cat)[side]
    expect(Math.hypot(path[3].x - path[9].x, path[3].y - path[9].y)).toBeGreaterThan(rx)
  }
})

it('戴帽躲到桌下时，内臂不会从外肩上方穿出', () => {
  const pose = posture(-0.16)
  pose.e = 0.215
  pose.f = 0.792
  const cat = { left: 0, right: 0, hide: 1, sway: 0 }
  const { paws } = station(true, caps.length - 1, 0.086)
  const { path } = deskArms(paws, pose, 0, cat, true).left
  expect(path[12].y).toBeGreaterThan(path[0].y)
})

it.each([false, true])('待机电脑工位下鼠标手外腕不折角且键盘手内腕不上勾，戴帽 %s', (hat) => {
  const pose = posture()
  for (const right of [false, true]) {
    const { paws } = layout({ ...idle, settings: { ...idle.settings, right } }, false)
    const arms = deskArms(paws, pose, 0, undefined, hat)
    const mouseArm = arms[right ? 'right' : 'left']
    const kbdArm = arms[right ? 'left' : 'right']
    expect(mouseArm.path[1].y).toBeLessThanOrEqual(mouseArm.path[2].y + 0.005)
    expect(kbdArm.path[10].y).toBeGreaterThanOrEqual(Math.min(kbdArm.path[9].y, kbdArm.path[12].y) - 0.05)
  }
})
