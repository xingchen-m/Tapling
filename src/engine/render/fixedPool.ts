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

  // 原地移除失效粒子，保持存活粒子的叠绘顺序。
  forEachAlive(update: (item: T) => boolean): void {
    let write = 0
    for (let read = 0; read < this.list.length; read++) {
      const item = this.list[read]
      if (!update(item)) continue
      if (write !== read) this.list[write] = item
      write++
    }
    this.list.length = write
  }

  clear(): void {
    this.list.length = 0
  }
}
