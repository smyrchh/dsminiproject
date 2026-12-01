interface Node<T> { value: T; next?: Node<T> }
export class LinkedList<T> {
  private head?: Node<T>
  private count = 0
  append(value: T) { const node: Node<T> = { value }; if (!this.head) this.head = node; else { let current = this.head; while (current.next) current = current.next; current.next = node } this.count++ }
  values() { const result: T[] = []; let current = this.head; while (current) { result.push(current.value); current = current.next } return result }
  get size() { return this.count }
  clear() { this.head = undefined; this.count = 0 }
}
