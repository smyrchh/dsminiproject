/** Fixed-capacity FIFO circular queue using modulo index wrap-around. */
export class CircularQueue<T> {
  private items: (T | undefined)[]
  private frontIndex = 0
  private rearIndex = -1
  private count = 0

  constructor(public readonly capacity: number) {
    this.items = new Array(capacity)
  }

  enqueue(item: T): boolean {
    if (this.isFull() || this.capacity <= 0) return false
    this.rearIndex = (this.rearIndex + 1) % this.capacity
    this.items[this.rearIndex] = item
    this.count++
    return true
  }

  dequeue(): T | undefined {
    if (this.isEmpty()) return undefined
    const item = this.items[this.frontIndex]
    this.items[this.frontIndex] = undefined
    this.frontIndex = (this.frontIndex + 1) % this.capacity
    this.count--
    if (this.count === 0) {
      this.frontIndex = 0
      this.rearIndex = -1
    }
    return item
  }

  front() {
    return this.isEmpty() ? undefined : this.items[this.frontIndex]
  }

  rear() {
    return this.isEmpty() ? undefined : this.items[this.rearIndex]
  }

  get frontSlot() {
    return this.isEmpty() ? -1 : this.frontIndex
  }

  get rearSlot() {
    return this.isEmpty() ? -1 : this.rearIndex
  }

  isEmpty() {
    return this.count === 0
  }

  isFull() {
    return this.count === this.capacity
  }

  get size() {
    return this.count
  }

  /** Returns raw backing slots so callers can visualize circular buffer wrap-around. */
  values() {
    return Array.from({ length: this.capacity }, (_, index) => this.items[index])
  }

  /** Returns active items ordered from front to rear. */
  orderedValues(): T[] {
    const ordered: T[] = []
    for (let offset = 0; offset < this.count; offset++) {
      const slot = (this.frontIndex + offset) % this.capacity
      const item = this.items[slot]
      if (item !== undefined) ordered.push(item)
    }
    return ordered
  }

  clone(): CircularQueue<T> {
    const copy = new CircularQueue<T>(this.capacity)
    copy.items = [...this.items]
    copy.frontIndex = this.frontIndex
    copy.rearIndex = this.rearIndex
    copy.count = this.count
    return copy
  }

  clear() {
    this.items = new Array(this.capacity)
    this.frontIndex = 0
    this.rearIndex = -1
    this.count = 0
  }
}
