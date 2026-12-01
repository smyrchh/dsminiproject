import assert from 'node:assert/strict'
import test from 'node:test'
import { CircularQueue } from '../src/algorithms/CircularQueue'
import { Graph } from '../src/algorithms/Graph'
import { HashTable } from '../src/algorithms/HashTable'
import { LinkedList } from '../src/algorithms/LinkedList'
import { PriorityQueue } from '../src/algorithms/PriorityQueue'
import { binarySearch, binarySearchWithTrace, lowerBound } from '../src/algorithms/Searching'
import { bubbleSort, mergeSort } from '../src/algorithms/Sorting'
import { Stack } from '../src/algorithms/Stack'
import { networkEdges, networkNodes } from '../src/data/network'

test('PriorityQueue extracts items in descending priority order', () => {
  const pq = new PriorityQueue([
    { id: 'A', priority: 40 },
    { id: 'B', priority: 95 },
    { id: 'C', priority: 70 },
    { id: 'D', priority: 85 },
  ])
  assert.equal(pq.size, 4)
  assert.equal(pq.peek()?.id, 'B')
  assert.deepEqual(
    [pq.extractMax()?.id, pq.extractMax()?.id, pq.extractMax()?.id, pq.extractMax()?.id],
    ['B', 'D', 'C', 'A'],
  )
  assert.equal(pq.extractMax(), undefined)
  assert.ok(pq.comparisons > 0)
})

test('CircularQueue handles modulo wrap-around and full/empty bounds', () => {
  const queue = new CircularQueue<string>(3)
  assert.equal(queue.enqueue('J1'), true)
  assert.equal(queue.enqueue('J2'), true)
  assert.equal(queue.enqueue('J3'), true)
  assert.equal(queue.enqueue('J4'), false)
  assert.equal(queue.isFull(), true)

  assert.equal(queue.dequeue(), 'J1')
  assert.equal(queue.frontSlot, 1)
  assert.equal(queue.enqueue('J4'), true)
  assert.equal(queue.rearSlot, 0)
  assert.deepEqual(queue.orderedValues(), ['J2', 'J3', 'J4'])

  assert.equal(queue.dequeue(), 'J2')
  assert.equal(queue.dequeue(), 'J3')
  assert.equal(queue.dequeue(), 'J4')
  assert.equal(queue.isEmpty(), true)
  assert.equal(queue.frontSlot, -1)
})

test('HashTable handles collisions, tombstones on delete, and auto-resizing', () => {
  const table = new HashTable<number>(7)
  // Insert enough keys to force collisions and prime rehash (> 0.7 load)
  const keys = ['FRM-001', 'FRM-002', 'FRM-003', 'FRM-004', 'FRM-005', 'FRM-006', 'FRM-007', 'FRM-008']
  keys.forEach((key, idx) => table.set(key, (idx + 1) * 10))

  assert.equal(table.size, 8)
  assert.ok(table.capacityCount > 7)
  keys.forEach((key, idx) => {
    const stats = table.getWithStats(key)
    assert.equal(stats.found, true)
    assert.equal(stats.value, (idx + 1) * 10)
    assert.ok(stats.probes >= 1)
  })

  // Delete middle key and verify remaining keys stay reachable
  assert.equal(table.delete('FRM-004'), true)
  assert.equal(table.delete('FRM-004'), false)
  assert.equal(table.has('FRM-004'), false)
  assert.equal(table.get('FRM-005'), 50)
  assert.equal(table.size, 7)
})

test('Graph computes BFS/DFS tree edges, shortest paths, and outage rerouting', () => {
  const graph = new Graph(networkNodes, networkEdges)

  const bfs = graph.bfsDetailed('RES')
  assert.equal(bfs.order[0], 'RES')
  assert.equal(bfs.order.length, networkNodes.length)
  assert.equal(bfs.unreachable.length, 0)
  assert.equal(bfs.treeEdges.length, networkNodes.length - 1)

  // Shortest path from RES to F2 (FRM-003) has 3 hops: RES -> J1 -> P1 -> F2
  const direct = graph.shortestPath('RES', 'F2')
  assert.equal(direct.reachable, true)
  assert.equal(direct.hops, 3)

  // Taking P1 offline cuts off F1, but F2 reroutes via P2
  const blocked = new Set(['P1'])
  const outageBfs = graph.bfsDetailed('RES', blocked)
  assert.ok(outageBfs.unreachable.includes('F1'))
  assert.ok(!outageBfs.unreachable.includes('F2'))

  const rerouted = graph.shortestPath('RES', 'F2', blocked)
  assert.equal(rerouted.reachable, true)
  assert.ok(!rerouted.path.includes('P1'))
  assert.ok(rerouted.path.includes('P2'))
})

test('Sorting and Searching algorithms produce consistent results and telemetry', () => {
  const input = [42, 11, 78, 19, 42, 5]
  const cmp = (a: number, b: number) => a - b
  const bubbled = bubbleSort(input, cmp)
  const merged = mergeSort(input, cmp)

  assert.deepEqual(bubbled.result, [5, 11, 19, 42, 42, 78])
  assert.deepEqual(merged.result, [5, 11, 19, 42, 42, 78])
  assert.ok(merged.comparisons <= bubbled.comparisons)

  assert.equal(binarySearch(merged.result, 19, cmp), 2)
  assert.equal(binarySearch(merged.result, 99, cmp), -1)

  const traced = binarySearchWithTrace(merged.result, 78, cmp)
  assert.equal(traced.index, 5)
  assert.ok(traced.comparisons >= 1)
  assert.ok(traced.visitedIndices.length === traced.comparisons)
  assert.equal(lowerBound(merged.result, 42, cmp), 3)
})

test('LinkedList and Stack maintain insertion and LIFO semantics', () => {
  const list = new LinkedList<string>()
  list.append('FRM-001')
  list.append('FRM-002')
  assert.deepEqual(list.values(), ['FRM-001', 'FRM-002'])
  list.replaceAll(['FRM-003'])
  assert.deepEqual(list.values(), ['FRM-003'])
  assert.equal(list.size, 1)

  const stack = new Stack<number>()
  stack.push(1)
  stack.push(2)
  assert.equal(stack.peek(), 2)
  assert.equal(stack.pop(), 2)
  assert.equal(stack.pop(), 1)
  assert.equal(stack.size, 0)
})
