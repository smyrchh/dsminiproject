export interface BinarySearchResult {
  index: number
  comparisons: number
  visitedIndices: number[]
}

/** Standard binary search on a sorted array returning the matched index or -1. */
export function binarySearch<T>(items: T[], target: T, compare: (a: T, b: T) => number): number {
  return binarySearchWithTrace(items, target, compare).index
}

/** Binary search that also records comparison count and probed midpoint indices. */
export function binarySearchWithTrace<T>(
  items: T[],
  target: T,
  compare: (a: T, b: T) => number,
): BinarySearchResult {
  let low = 0
  let high = items.length - 1
  let comparisons = 0
  const visitedIndices: number[] = []

  while (low <= high) {
    const middle = Math.floor((low + high) / 2)
    visitedIndices.push(middle)
    comparisons++
    const result = compare(items[middle], target)
    if (result === 0) return { index: middle, comparisons, visitedIndices }
    if (result < 0) low = middle + 1
    else high = middle - 1
  }

  return { index: -1, comparisons, visitedIndices }
}

/** Returns the first index where predicate(items[i]) >= 0 in a sorted array. */
export function lowerBound<T>(items: T[], target: T, compare: (a: T, b: T) => number): number {
  let low = 0
  let high = items.length
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (compare(items[middle], target) < 0) low = middle + 1
    else high = middle
  }
  return low
}
