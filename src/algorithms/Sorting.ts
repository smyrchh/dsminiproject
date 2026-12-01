export interface SortResult<T> {
  result: T[]
  swaps: number
  comparisons: number
}

/** Early-exiting bubble sort returning sorted items, swap count, and comparisons. */
export function bubbleSort<T>(items: T[], compare: (a: T, b: T) => number): SortResult<T> {
  const result = [...items]
  let swaps = 0
  let comparisons = 0

  for (let end = result.length - 1; end > 0; end--) {
    let changed = false
    for (let index = 0; index < end; index++) {
      comparisons++
      if (compare(result[index], result[index + 1]) > 0) {
        ;[result[index], result[index + 1]] = [result[index + 1], result[index]]
        swaps++
        changed = true
      }
    }
    if (!changed) break
  }

  return { result, swaps, comparisons }
}

/** Stable O(n log n) merge sort returning sorted items, write operations, and comparisons. */
export function mergeSort<T>(items: T[], compare: (a: T, b: T) => number): SortResult<T> {
  let comparisons = 0
  let swaps = 0

  const sort = (slice: T[]): T[] => {
    if (slice.length <= 1) return [...slice]
    const mid = Math.floor(slice.length / 2)
    const left = sort(slice.slice(0, mid))
    const right = sort(slice.slice(mid))
    const merged: T[] = []
    let i = 0
    let j = 0

    while (i < left.length && j < right.length) {
      comparisons++
      if (compare(left[i], right[j]) <= 0) {
        merged.push(left[i++])
      } else {
        merged.push(right[j++])
        swaps++
      }
    }

    while (i < left.length) merged.push(left[i++])
    while (j < right.length) merged.push(right[j++])
    return merged
  }

  return { result: sort(items), swaps, comparisons }
}
