import type { NetworkEdge, NetworkNode } from '../types'

export interface TraversalResult {
  order: string[]
  treeEdges: NetworkEdge[]
  distances: Record<string, number>
  unreachable: string[]
}

export interface ShortestPathResult {
  path: string[]
  edges: NetworkEdge[]
  hops: number
  reachable: boolean
}

/** Undirected adjacency-list graph supporting BFS, DFS, shortest paths, and node outages. */
export class Graph {
  private adjacency: { [key: string]: string[] } = {}

  constructor(public readonly nodes: NetworkNode[], edges: NetworkEdge[]) {
    nodes.forEach((node) => {
      this.adjacency[node.id] = []
    })
    edges.forEach((edge) => {
      if (this.adjacency[edge.from] && this.adjacency[edge.to]) {
        this.adjacency[edge.from].push(edge.to)
        this.adjacency[edge.to].push(edge.from)
      }
    })
  }

  neighbors(id: string, blockedNodes?: Set<string>): string[] {
    const list = this.adjacency[id] ?? []
    return blockedNodes ? list.filter((neighbor) => !blockedNodes.has(neighbor)) : list
  }

  bfs(start: string, blockedNodes?: Set<string>): string[] {
    return this.bfsDetailed(start, blockedNodes).order
  }

  /** Breadth-first traversal returning visit order, discovery tree edges, hop distances, and unreachable nodes. */
  bfsDetailed(start: string, blockedNodes?: Set<string>): TraversalResult {
    if (!this.adjacency[start] || blockedNodes?.has(start)) {
      return {
        order: [],
        treeEdges: [],
        distances: {},
        unreachable: this.nodes.filter((n) => !blockedNodes?.has(n.id)).map((n) => n.id),
      }
    }

    const order: string[] = []
    const treeEdges: NetworkEdge[] = []
    const distances: Record<string, number> = { [start]: 0 }
    const seen = new Set<string>([start])
    const queue = [start]

    while (queue.length) {
      const current = queue.shift()!
      order.push(current)
      for (const neighbor of this.neighbors(current, blockedNodes)) {
        if (!seen.has(neighbor)) {
          seen.add(neighbor)
          distances[neighbor] = distances[current] + 1
          treeEdges.push({ from: current, to: neighbor })
          queue.push(neighbor)
        }
      }
    }

    const unreachable = this.nodes
      .filter((node) => !blockedNodes?.has(node.id) && !seen.has(node.id))
      .map((node) => node.id)

    return { order, treeEdges, distances, unreachable }
  }

  dfs(start: string, blockedNodes?: Set<string>): string[] {
    return this.dfsDetailed(start, blockedNodes).order
  }

  /** Depth-first traversal returning visit order, discovery tree edges, hop depths, and unreachable nodes. */
  dfsDetailed(start: string, blockedNodes?: Set<string>): TraversalResult {
    if (!this.adjacency[start] || blockedNodes?.has(start)) {
      return {
        order: [],
        treeEdges: [],
        distances: {},
        unreachable: this.nodes.filter((n) => !blockedNodes?.has(n.id)).map((n) => n.id),
      }
    }

    const order: string[] = []
    const treeEdges: NetworkEdge[] = []
    const distances: Record<string, number> = {}
    const seen = new Set<string>()

    const walk = (id: string, depth: number) => {
      seen.add(id)
      distances[id] = depth
      order.push(id)
      for (const neighbor of this.neighbors(id, blockedNodes)) {
        if (!seen.has(neighbor)) {
          treeEdges.push({ from: id, to: neighbor })
          walk(neighbor, depth + 1)
        }
      }
    }

    walk(start, 0)

    const unreachable = this.nodes
      .filter((node) => !blockedNodes?.has(node.id) && !seen.has(node.id))
      .map((node) => node.id)

    return { order, treeEdges, distances, unreachable }
  }

  /** Finds the minimum-hop path between two nodes using BFS parent pointers. */
  shortestPath(start: string, target: string, blockedNodes?: Set<string>): ShortestPathResult {
    if (
      !this.adjacency[start] ||
      !this.adjacency[target] ||
      blockedNodes?.has(start) ||
      blockedNodes?.has(target)
    ) {
      return { path: [], edges: [], hops: -1, reachable: false }
    }
    if (start === target) {
      return { path: [start], edges: [], hops: 0, reachable: true }
    }

    const parent: Record<string, string | null> = { [start]: null }
    const queue = [start]

    while (queue.length) {
      const current = queue.shift()!
      for (const neighbor of this.neighbors(current, blockedNodes)) {
        if (!(neighbor in parent)) {
          parent[neighbor] = current
          if (neighbor === target) {
            const path: string[] = []
            let cursor: string | null = target
            while (cursor !== null) {
              path.unshift(cursor)
              cursor = parent[cursor] ?? null
            }
            const edges: NetworkEdge[] = []
            for (let i = 0; i < path.length - 1; i++) {
              edges.push({ from: path[i], to: path[i + 1] })
            }
            return { path, edges, hops: edges.length, reachable: true }
          }
          queue.push(neighbor)
        }
      }
    }

    return { path: [], edges: [], hops: -1, reachable: false }
  }
}
