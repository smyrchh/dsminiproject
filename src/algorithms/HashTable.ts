export class HashTable<T> {
  private keys: (string | undefined)[]
  private values: (T | undefined)[]
  constructor(private capacity = 31) { this.keys = new Array(capacity); this.values = new Array(capacity) }
  private hash(key: string) { let total = 0; for (let index = 0; index < key.length; index++) total = (total * 31 + key.charCodeAt(index)) % this.capacity; return total }
  set(key: string, value: T) { let index = this.hash(key); while (this.keys[index] && this.keys[index] !== key) index = (index + 1) % this.capacity; this.keys[index] = key; this.values[index] = value }
  get(key: string) { let index = this.hash(key); let attempts = 0; while (this.keys[index] && attempts < this.capacity) { if (this.keys[index] === key) return this.values[index]; index = (index + 1) % this.capacity; attempts++ } return undefined }
}
