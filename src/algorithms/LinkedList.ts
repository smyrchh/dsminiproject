interface Node<T> {
  value: T
  next?: Node<T>
}

/** Singly linked list maintaining insertion order for completed irrigation logs. */
export class LinkedList<T> {
  private head?: Node<T>
  private tail?: Node<T>
  private count = 0

  append(value: T) {
    const node: Node<T> = { value }
    if (!this.head) {
      this.head = node
      this.tail = node
    } else if (this.tail) {
      this.tail.next = node
      this.tail = node
    }
    this.count++
  }

  replaceAll(items: T[]) {
    this.clear()
    items.forEach((item) => this.append(item))
  }

  values() {
    const result: T[] = []
    let current = this.head
    while (current) {
      result.push(current.value)
      current = current.next
    }
    return result
  }

  get size() {
    return this.count
  }

  clear() {
    this.head = undefined
    this.tail = undefined
    this.count = 0
  }
}
