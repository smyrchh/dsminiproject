const DELETED = Symbol('deleted')

type KeySlot = string | typeof DELETED | undefined

export interface HashLookupResult<T> {
  value: T | undefined
  bucket: number
  probes: number
  found: boolean
}

export interface HashEntry<T> {
  key: string
  value: T
  bucket: number
}

/**
 * Open-addressed hash table using polynomial rolling hashes, linear probing,
 * tombstone deletions, and automatic prime-sized rehashing above 0.7 load.
 */
export class HashTable<T> {
  private keys: KeySlot[]
  private values: (T | undefined)[]
  private count = 0
  private capacity: number
  totalCollisions = 0

  constructor(capacity = 31) {
    this.capacity = Math.max(7, capacity)
    this.keys = new Array(this.capacity)
    this.values = new Array(this.capacity)
  }

  private hash(key: string, mod = this.capacity): number {
    let total = 0
    for (let index = 0; index < key.length; index++) {
      total = (total * 31 + key.charCodeAt(index)) % mod
    }
    return total
  }

  private nextCapacity(): number {
    let candidate = this.capacity * 2 + 1
    while (!isPrime(candidate)) candidate += 2
    return candidate
  }

  private rehash(newCapacity: number) {
    const oldKeys = this.keys
    const oldValues = this.values
    this.capacity = newCapacity
    this.keys = new Array(newCapacity)
    this.values = new Array(newCapacity)
    this.count = 0
    this.totalCollisions = 0

    for (let i = 0; i < oldKeys.length; i++) {
      const key = oldKeys[i]
      if (typeof key === 'string' && oldValues[i] !== undefined) {
        this.set(key, oldValues[i] as T)
      }
    }
  }

  set(key: string, value: T) {
    if ((this.count + 1) / this.capacity > 0.7) {
      this.rehash(this.nextCapacity())
    }

    let index = this.hash(key)
    let firstDeleted = -1
    let probes = 0

    while (probes < this.capacity) {
      const slot = this.keys[index]
      if (slot === undefined) {
        const target = firstDeleted !== -1 ? firstDeleted : index
        this.keys[target] = key
        this.values[target] = value
        this.count++
        return
      }
      if (slot === key) {
        this.values[index] = value
        return
      }
      if (slot === DELETED && firstDeleted === -1) {
        firstDeleted = index
      } else if (slot !== DELETED) {
        this.totalCollisions++
      }
      index = (index + 1) % this.capacity
      probes++
    }

    if (firstDeleted !== -1) {
      this.keys[firstDeleted] = key
      this.values[firstDeleted] = value
      this.count++
    }
  }

  get(key: string): T | undefined {
    return this.getWithStats(key).value
  }

  /** Looks up a key and reports the home bucket and probe count for telemetry. */
  getWithStats(key: string): HashLookupResult<T> {
    const startBucket = this.hash(key)
    let index = startBucket
    let probes = 0

    while (probes < this.capacity) {
      const slot = this.keys[index]
      probes++
      if (slot === undefined) {
        return { value: undefined, bucket: startBucket, probes, found: false }
      }
      if (slot === key) {
        return { value: this.values[index], bucket: index, probes, found: true }
      }
      index = (index + 1) % this.capacity
    }

    return { value: undefined, bucket: startBucket, probes, found: false }
  }

  has(key: string): boolean {
    return this.getWithStats(key).found
  }

  delete(key: string): boolean {
    let index = this.hash(key)
    let probes = 0
    while (probes < this.capacity) {
      const slot = this.keys[index]
      if (slot === undefined) return false
      if (slot === key) {
        this.keys[index] = DELETED
        this.values[index] = undefined
        this.count--
        return true
      }
      index = (index + 1) % this.capacity
      probes++
    }
    return false
  }

  entries(): HashEntry<T>[] {
    const result: HashEntry<T>[] = []
    for (let i = 0; i < this.keys.length; i++) {
      const slot = this.keys[i]
      if (typeof slot === 'string' && this.values[i] !== undefined) {
        result.push({ key: slot, value: this.values[i] as T, bucket: i })
      }
    }
    return result
  }

  get size() {
    return this.count
  }

  get capacityCount() {
    return this.capacity
  }

  get loadFactor() {
    return Number((this.count / this.capacity).toFixed(2))
  }
}

function isPrime(value: number): boolean {
  if (value < 2) return false
  for (let d = 2; d * d <= value; d++) {
    if (value % d === 0) return false
  }
  return true
}
