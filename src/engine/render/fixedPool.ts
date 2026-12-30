// 固定容量对象池：更新时原地压缩移除失效项，避免每帧 filter 产生临时数组和 GC 抖动。
export class FixedPool<T> {
  private readonly list: T[] = []

  constructor(private readonly capacity: number) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new RangeError(`FixedPool capacity must be a positive integer, got ${capacity}`)
    }
  }

  get length(): number {
    return this.list.length
  }

  get maxCapacity(): number {
    return this.capacity
  }

  hasActive(): boolean {
    return this.list.length > 0
  }

  items(): readonly T[] {
    return this.list
  }

  push(item: T): void {
    // 超出容量时丢弃最早写入的元素，保留绘制顺序并避免无限增长。
    if (this.list.length >= this.capacity) {
      this.list.shift()
    }
    this.list.push(item)
  }

  /**
   * 遍历所有活跃元素，回调返回 false 时就地移除。
   * 当保序很重要时（例如粒子叠绘层级），使用原地压缩而非末尾交换。
   */
  forEachAlive(update: (item: T) => boolean, preserveOrder = true): void {
    if (preserveOrder) {
      let write = 0
      for (let read = 0; read < this.list.length; read++) {
        const item = this.list[read]
        if (update(item)) {
          if (write !== read) this.list[write] = item
          write++
        }
      }
      this.list.length = write
      return
    }
    let i = 0
    while (i < this.list.length) {
      const item = this.list[i]
      if (update(item)) {
        i++
      } else {
        const last = this.list.pop()!
        if (i < this.list.length) this.list[i] = last
      }
    }
  }

  clear(): void {
    this.list.length = 0
  }
}
