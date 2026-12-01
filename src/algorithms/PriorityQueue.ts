export interface HeapItem { id: string; priority: number }

export class PriorityQueue<T extends HeapItem> {
  private heap: T[] = []
  comparisons = 0
  operations: string[] = []

  constructor(items: T[] = []) { items.forEach((item) => this.insert(item)) }
  get size() { return this.heap.length }
  get values() { return [...this.heap] }

  insert(item: T) {
    this.heap.push(item)
    let index = this.heap.length - 1
    this.operations.push(`Insert ${item.id} (${item.priority})`)
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2)
      this.comparisons++
      if (this.heap[parent].priority >= this.heap[index].priority) break
      ;[this.heap[parent], this.heap[index]] = [this.heap[index], this.heap[parent]]
      index = parent
    }
  }

  extractMax(): T | undefined {
    if (!this.heap.length) return undefined
    const max = this.heap[0]
    const last = this.heap.pop()!
    if (this.heap.length) {
      this.heap[0] = last
      let index = 0
      while (true) {
        const left = index * 2 + 1
        const right = left + 1
        let largest = index
        if (left < this.heap.length) { this.comparisons++; if (this.heap[left].priority > this.heap[largest].priority) largest = left }
        if (right < this.heap.length) { this.comparisons++; if (this.heap[right].priority > this.heap[largest].priority) largest = right }
        if (largest === index) break
        ;[this.heap[index], this.heap[largest]] = [this.heap[largest], this.heap[index]]
        index = largest
      }
    }
    this.operations.push(`Extract max → ${max.id}`)
    return max
  }

  peek() { return this.heap[0] }
  clear() { this.heap = []; this.comparisons = 0; this.operations = [] }
}
