import type { NetworkEdge, NetworkNode } from '../types'

export class Graph {
  private adjacency: { [key: string]: string[] } = {}
  constructor(public readonly nodes: NetworkNode[], edges: NetworkEdge[]) { nodes.forEach((node) => { this.adjacency[node.id] = [] }); edges.forEach((edge) => { this.adjacency[edge.from].push(edge.to); this.adjacency[edge.to].push(edge.from) }) }
  neighbors(id: string) { return this.adjacency[id] ?? [] }
  bfs(start: string) { const visited: string[] = []; const seen: { [key: string]: boolean } = {}; const queue = [start]; seen[start] = true; while (queue.length) { const current = queue.shift()!; visited.push(current); this.neighbors(current).forEach((neighbor) => { if (!seen[neighbor]) { seen[neighbor] = true; queue.push(neighbor) } }) } return visited }
  dfs(start: string) { const visited: string[] = []; const seen: { [key: string]: boolean } = {}; const walk = (id: string) => { seen[id] = true; visited.push(id); this.neighbors(id).forEach((neighbor) => { if (!seen[neighbor]) walk(neighbor) }) }; walk(start); return visited }
}
