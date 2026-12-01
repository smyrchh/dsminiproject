export class CircularQueue<T> {
  private items: (T | undefined)[]
  private frontIndex = 0
  private rearIndex = -1
  private count = 0
  constructor(public readonly capacity: number) { this.items = new Array(capacity) }
  enqueue(item: T) { if (this.isFull()) return false; this.rearIndex = (this.rearIndex + 1) % this.capacity; this.items[this.rearIndex] = item; this.count++; return true }
  dequeue() { if (this.isEmpty()) return undefined; const item = this.items[this.frontIndex]; this.items[this.frontIndex] = undefined; this.frontIndex = (this.frontIndex + 1) % this.capacity; this.count--; return item }
  front() { return this.isEmpty() ? undefined : this.items[this.frontIndex] }
  rear() { return this.isEmpty() ? undefined : this.items[this.rearIndex] }
  isEmpty() { return this.count === 0 }
  isFull() { return this.count === this.capacity }
  get size() { return this.count }
  values() { return Array.from({ length: this.capacity }, (_, index) => this.items[index]) }
  clear() { this.items = new Array(this.capacity); this.frontIndex = 0; this.rearIndex = -1; this.count = 0 }
}
