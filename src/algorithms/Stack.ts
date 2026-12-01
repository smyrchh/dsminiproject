/** LIFO stack backing scheduler snapshot undo history. */
export class Stack<T> {
  private items: T[] = []

  push(value: T) {
    this.items.push(value)
  }

  pop() {
    return this.items.pop()
  }

  peek() {
    return this.items[this.items.length - 1]
  }

  values() {
    return [...this.items]
  }

  get size() {
    return this.items.length
  }

  clear() {
    this.items = []
  }
}
