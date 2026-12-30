import { describe, expect, it } from 'vitest'
import { FixedPool } from './fixedPool'

describe('FixedPool', () => {
  it('enforces capacity by dropping the oldest items', () => {
    const pool = new FixedPool<number>(3)
    pool.push(1)
    pool.push(2)
    pool.push(3)
    pool.push(4)
    expect(pool.length).toBe(3)
    expect(pool.items()).toEqual([2, 3, 4])
  })

  it('compacts in place preserving order when elements expire', () => {
    const pool = new FixedPool<{ id: number; life: number }>(5)
    pool.push({ id: 1, life: 1 })
    pool.push({ id: 2, life: 0 })
    pool.push({ id: 3, life: 2 })
    pool.push({ id: 4, life: 0 })
    pool.push({ id: 5, life: 1 })

    pool.forEachAlive((item) => {
      item.life -= 1
      return item.life > 0
    })

    expect(pool.items().map((x) => x.id)).toEqual([3])
    expect(pool.hasActive()).toBe(true)
    pool.clear()
    expect(pool.length).toBe(0)
    expect(pool.hasActive()).toBe(false)
  })

  it('supports swap-remove when order does not matter', () => {
    const pool = new FixedPool<number>(4)
    pool.push(10)
    pool.push(20)
    pool.push(30)
    pool.push(40)
    pool.forEachAlive((n) => n !== 20, false)
    expect(pool.length).toBe(3)
    expect(pool.items()).toContain(10)
    expect(pool.items()).toContain(30)
    expect(pool.items()).toContain(40)
    expect(pool.items()).not.toContain(20)
  })

  it('rejects non-positive or non-integer capacities', () => {
    expect(() => new FixedPool(0)).toThrow(RangeError)
    expect(() => new FixedPool(-2)).toThrow(RangeError)
    expect(() => new FixedPool(1.5)).toThrow(RangeError)
  })
})
