import { expect, it } from 'vitest'
import { MascotBehavior } from './scheduler'
it('只为实际开始的动作设置冷却时间', () => {
  const behavior = new MascotBehavior('playful', 3)
  expect(behavior.choose(0, { manner: 1 })).toBe('manner')
  expect(behavior.choose(2, { manner: 1 })).toBe('manner')
  behavior.start('manner', 2)
  expect(behavior.choose(8, { manner: 1 })).toBeNull()
  expect(behavior.choose(16, { manner: 1 })).toBe('manner')
})
it('过滤非法权重并遵守打断间隔', () => {
  const b = new MascotBehavior('curious', 1)
  expect(b.choose(0, { idle: -1, manner: Infinity })).toBeNull()
  b.interrupt(1)
  expect(b.choose(1.1, { idle: 1 })).toBeNull()
  expect(b.choose(3, { idle: 1 })).toBe('idle')
})
