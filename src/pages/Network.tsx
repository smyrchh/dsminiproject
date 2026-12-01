import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { AlertTriangle, GitBranch, Play, RotateCcw, Route, Share2, ShieldAlert } from 'lucide-react'
import { Graph } from '../algorithms/Graph'
import { AlgorithmPanel } from '../components/AlgorithmPanel'
import { networkEdges, networkNodes } from '../data/network'
import type { NetworkEdge } from '../types'

type TraversalMode = 'BFS' | 'DFS' | 'SHORTEST'

function edgeKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`
}

export function Network() {
  const graph = useMemo(() => new Graph(networkNodes, networkEdges), [])
  const [start, setStart] = useState('RES')
  const [target, setTarget] = useState('F2')
  const [mode, setMode] = useState<TraversalMode>('BFS')
  const [blockedIds, setBlockedIds] = useState<string[]>([])
  const [visited, setVisited] = useState<string[]>([])
  const [activeEdges, setActiveEdges] = useState<NetworkEdge[]>([])
  const [pathSummary, setPathSummary] = useState<{
    hops: number
    reachable: boolean
    ran: boolean
  }>({ hops: 0, reachable: true, ran: false })
  const [running, setRunning] = useState(false)
  const timersRef = useRef<number[]>([])

  const startSelectId = useId()
  const targetSelectId = useId()

  const blockedSet = useMemo(() => new Set(blockedIds), [blockedIds])

  const nodeMap = useMemo(() => {
    const map: { [key: string]: (typeof networkNodes)[number] } = {}
    networkNodes.forEach((node) => {
      map[node.id] = node
    })
    return map
  }, [])

  const outageImpact = useMemo(() => graph.bfsDetailed('RES', blockedSet), [graph, blockedSet])
  const unreachableFarms = useMemo(
    () =>
      outageImpact.unreachable.filter((id) => nodeMap[id]?.type === 'farm').map((id) => nodeMap[id]),
    [outageImpact.unreachable, nodeMap],
  )

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
  }

  useEffect(() => clearTimers, [])

  const reset = () => {
    clearTimers()
    setVisited([])
    setActiveEdges([])
    setPathSummary({ hops: 0, reachable: true, ran: false })
    setRunning(false)
  }

  const toggleOutage = (nodeId: string) => {
    reset()
    setBlockedIds((current) =>
      current.includes(nodeId) ? current.filter((id) => id !== nodeId) : [...current, nodeId],
    )
  }

  const run = (nextMode = mode) => {
    clearTimers()
    setVisited([])
    setActiveEdges([])

    if (nextMode === 'SHORTEST') {
      const sp = graph.shortestPath(start, target, blockedSet)
      setPathSummary({ hops: sp.hops, reachable: sp.reachable, ran: true })
      if (!sp.reachable || sp.path.length === 0) {
        setRunning(false)
        return
      }
      setRunning(true)
      sp.path.forEach((id, index) => {
        const timerId = window.setTimeout(() => {
          setVisited((items) => [...items, id])
          if (index > 0) {
            const edge = sp.edges[index - 1]
            setActiveEdges((edges) => [...edges, edge])
          }
          if (index === sp.path.length - 1) setRunning(false)
        }, index * 260)
        timersRef.current.push(timerId)
      })
      return
    }

    const traversal =
      nextMode === 'BFS' ? graph.bfsDetailed(start, blockedSet) : graph.dfsDetailed(start, blockedSet)
    setPathSummary({ hops: 0, reachable: traversal.order.length > 0, ran: true })
    if (traversal.order.length === 0) {
      setRunning(false)
      return
    }

    setRunning(true)
    const edgeByTarget = new Map<string, NetworkEdge>()
    traversal.treeEdges.forEach((edge) => edgeByTarget.set(edge.to, edge))

    traversal.order.forEach((id, index) => {
      const timerId = window.setTimeout(() => {
        setVisited((items) => [...items, id])
        const treeEdge = edgeByTarget.get(id)
        if (treeEdge) setActiveEdges((edges) => [...edges, treeEdge])
        if (index === traversal.order.length - 1) setRunning(false)
      }, index * 260)
      timersRef.current.push(timerId)
    })
  }

  const visitedEdgeKeys = useMemo(
    () => new Set(activeEdges.map((edge) => edgeKey(edge.from, edge.to))),
    [activeEdges],
  )

  const toggleableNodes = networkNodes.filter((n) => n.type === 'pump' || n.type === 'junction')

  return (
    <div className="page-body">
      <section className="network-intro">
        <div>
          <div className="eyebrow">GRAPH EXPLORER / ADJACENCY LIST</div>
          <h2>Follow the water through the network.</h2>
          <p>
            Run BFS/DFS traversals, compute shortest delivery routes, or take pumps offline to test
            network resilience.
          </p>
        </div>
        <div className="network-kpis">
          <div>
            <GitBranch size={17} aria-hidden="true" />
            <b>{networkNodes.length - blockedIds.length}</b>
            <span>active nodes</span>
          </div>
          <div>
            <Share2 size={17} aria-hidden="true" />
            <b>{networkEdges.length}</b>
            <span>connections</span>
          </div>
          <div>
            <Route size={17} aria-hidden="true" />
            <b>{visited.length}</b>
            <span>visited</span>
          </div>
        </div>
      </section>

      <div className="dashboard-grid network-grid">
        <section className="panel graph-panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">LIVE TOPOLOGY</div>
              <h2>Water distribution graph</h2>
            </div>
            <div className="graph-legend">
              <span>
                <i className="node-dot reservoir" aria-hidden="true" /> Reservoir
              </span>
              <span>
                <i className="node-dot pump" aria-hidden="true" /> Pump
              </span>
              <span>
                <i className="node-dot farm" aria-hidden="true" /> Farm
              </span>
              <span>
                <i className="node-dot offline" aria-hidden="true" /> Offline
              </span>
            </div>
          </div>

          <div className="graph-canvas">
            <svg viewBox="0 0 850 500" role="img" aria-label="Irrigation network graph">
              {networkEdges.map((edge) => {
                const from = nodeMap[edge.from]
                const to = nodeMap[edge.to]
                const isOffline = blockedSet.has(edge.from) || blockedSet.has(edge.to)
                const isVisited = visitedEdgeKeys.has(edgeKey(edge.from, edge.to))
                return (
                  <line
                    key={`${edge.from}-${edge.to}`}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    className={`graph-edge ${isVisited ? 'visited' : ''} ${isOffline ? 'offline' : ''}`}
                  />
                )
              })}

              {networkNodes.map((node) => {
                const isBlocked = blockedSet.has(node.id)
                const isUnreachableFromRes =
                  !isBlocked && outageImpact.unreachable.includes(node.id)
                const isVisited = visited.includes(node.id)
                return (
                  <g
                    className={`graph-node ${isVisited ? 'visited' : ''} ${isBlocked ? 'offline' : ''} ${isUnreachableFromRes ? 'isolated' : ''}`}
                    key={node.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Select ${node.id} (${node.label}) as start node`}
                    onClick={() => {
                      setStart(node.id)
                      reset()
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        setStart(node.id)
                        reset()
                      }
                    }}
                  >
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.type === 'farm' ? 24 : 28}
                      className={`node-circle ${node.type}`}
                    />
                    <text x={node.x} y={node.y + 4} textAnchor="middle" className="node-label">
                      {node.type === 'farm'
                        ? node.id
                        : node.type === 'reservoir'
                          ? 'R'
                          : node.type === 'pump'
                            ? 'P'
                            : 'J'}
                    </text>
                    <text x={node.x} y={node.y + 47} textAnchor="middle" className="node-name">
                      {isBlocked ? `${node.label} (OFF)` : node.label}
                    </text>
                    {start === node.id && (
                      <circle cx={node.x} cy={node.y} r={34} className="start-ring" />
                    )}
                    {mode === 'SHORTEST' && target === node.id && (
                      <circle cx={node.x} cy={node.y} r={38} className="target-ring" />
                    )}
                  </g>
                )
              })}
            </svg>
            <div className="graph-tip">
              Click any node to set traversal start · Dashed gold = start
              {mode === 'SHORTEST' ? ' · Dashed blue = target' : ''}
            </div>
          </div>

          <div className="outage-bar">
            <div className="outage-heading">
              <span className="eyebrow">
                <ShieldAlert size={13} aria-hidden="true" /> PUMP &amp; JUNCTION OUTAGE SIMULATOR
              </span>
              {blockedIds.length > 0 && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setBlockedIds([])
                    reset()
                  }}
                >
                  Restore all
                </button>
              )}
            </div>
            <div className="outage-chips">
              {toggleableNodes.map((node) => {
                const offline = blockedSet.has(node.id)
                return (
                  <button
                    type="button"
                    key={node.id}
                    aria-pressed={offline}
                    className={`outage-chip ${offline ? 'offline' : ''}`}
                    onClick={() => toggleOutage(node.id)}
                  >
                    {node.id} · {node.label} {offline ? '(Offline)' : ''}
                  </button>
                )
              })}
            </div>
            {blockedIds.length > 0 && (
              <div className={`outage-alert ${unreachableFarms.length ? 'warn' : 'ok'}`}>
                <AlertTriangle size={14} aria-hidden="true" />
                {unreachableFarms.length > 0 ? (
                  <span>
                    <b>{unreachableFarms.length} farm(s) isolated from Reservoir:</b>{' '}
                    {unreachableFarms.map((f) => `${f.id} (${f.label})`).join(', ')}
                  </span>
                ) : (
                  <span>
                    <b>Redundant path active:</b> All 5 farms remain reachable from Reservoir despite{' '}
                    {blockedIds.join(', ')} offline.
                  </span>
                )}
              </div>
            )}
          </div>
        </section>

        <section className="panel traversal-panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">TRAVERSAL CONSOLE</div>
              <h2>Run an algorithm</h2>
            </div>
            <span className="complexity-pill">O(V + E)</span>
          </div>

          <label className="select-label" htmlFor={startSelectId}>
            Starting node
            <select
              id={startSelectId}
              value={start}
              onChange={(event) => {
                setStart(event.target.value)
                reset()
              }}
            >
              {networkNodes.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.id} · {node.label} {blockedSet.has(node.id) ? '(Offline)' : ''}
                </option>
              ))}
            </select>
          </label>

          {mode === 'SHORTEST' && (
            <label className="select-label" htmlFor={targetSelectId}>
              Target node
              <select
                id={targetSelectId}
                value={target}
                onChange={(event) => {
                  setTarget(event.target.value)
                  reset()
                }}
              >
                {networkNodes.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.id} · {node.label} {blockedSet.has(node.id) ? '(Offline)' : ''}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="traversal-buttons three-up">
            <button
              type="button"
              className={mode === 'BFS' ? 'active' : ''}
              onClick={() => {
                setMode('BFS')
                reset()
              }}
            >
              <span>BFS</span>
              <small>Queue-based</small>
            </button>
            <button
              type="button"
              className={mode === 'DFS' ? 'active' : ''}
              onClick={() => {
                setMode('DFS')
                reset()
              }}
            >
              <span>DFS</span>
              <small>Stack / recursive</small>
            </button>
            <button
              type="button"
              className={mode === 'SHORTEST' ? 'active' : ''}
              onClick={() => {
                setMode('SHORTEST')
                reset()
              }}
            >
              <span>Shortest</span>
              <small>Min hops</small>
            </button>
          </div>

          <button
            type="button"
            className="primary-button run-button"
            onClick={() => run()}
            disabled={running}
          >
            <Play size={16} aria-hidden="true" />{' '}
            {running
              ? 'Tracing route...'
              : mode === 'SHORTEST'
                ? 'Find Shortest Path'
                : `Run ${mode}`}
          </button>

          <button type="button" className="reset-traversal" onClick={reset}>
            <RotateCcw size={14} aria-hidden="true" /> Reset traversal
          </button>

          <div className="traversal-result">
            <div className="result-heading">
              <span>
                {mode === 'SHORTEST' ? 'Shortest route' : `${mode} traversal order`}
              </span>
              <b>
                {mode === 'SHORTEST' && pathSummary.ran
                  ? pathSummary.reachable
                    ? `${pathSummary.hops} hops`
                    : 'Unreachable'
                  : `${visited.length} / ${networkNodes.length - blockedIds.length}`}
              </b>
            </div>
            {visited.length ? (
              <div className="visit-order">
                {visited.map((id, index) => (
                  <span key={id}>
                    <i>{index + 1}</i>
                    {id}
                    {index < visited.length - 1 && <b aria-hidden="true">→</b>}
                  </span>
                ))}
              </div>
            ) : pathSummary.ran && !pathSummary.reachable ? (
              <div className="empty-traversal warn-text">
                No active route available with current offline nodes ({blockedIds.join(', ')}).
              </div>
            ) : (
              <div className="empty-traversal">
                Choose a start node{mode === 'SHORTEST' ? ' and target' : ''}, then run.
              </div>
            )}
          </div>

          <div className="adjacency">
            <div className="eyebrow">ACTIVE ADJACENCY LIST · {start}</div>
            <div className="adjacency-row">
              <b>{start}</b>
              <span aria-hidden="true">→</span>
              {graph.neighbors(start, blockedSet).length ? (
                graph.neighbors(start, blockedSet).map((neighbor) => <i key={neighbor}>{neighbor}</i>)
              ) : (
                <em>No active neighbors</em>
              )}
            </div>
          </div>
        </section>
      </div>

      <AlgorithmPanel
        name={mode === 'SHORTEST' ? 'BFS shortest path & outage resilience' : 'Graph traversal'}
        input={`${networkNodes.length - blockedIds.length} active nodes, ${networkEdges.length} edges`}
        operation={
          visited.length
            ? `${mode} visited ${visited[visited.length - 1]}`
            : blockedIds.length
              ? `Offline: ${blockedIds.join(', ')}`
              : 'Awaiting traversal'
        }
        steps={
          mode === 'SHORTEST'
            ? [
                'Start BFS from source while skipping offline nodes',
                'Record parent[neighbor] = current on first discovery',
                'Backtrack from target via parent pointers for minimum hops',
              ]
            : [
                'Initialize visited set and traversal frontier',
                `Visit ${mode === 'BFS' ? 'the oldest queue item' : 'the newest stack item'}`,
                'Record discovery tree edge and skip offline nodes',
                'Repeat until frontier is empty',
              ]
        }
        time="O(V + E)"
        space="O(V)"
        code={
          mode === 'SHORTEST'
            ? 'queue.push(start); parent[start] = null\nwhile queue not empty:\n  u = queue.shift()\n  for v in adj[u] where not blocked:\n    if v unseen: parent[v] = u; queue.push(v)'
            : mode === 'BFS'
              ? 'queue.push(start)\nwhile queue not empty:\n  node = queue.shift()\n  visit(node)'
              : 'visit(node)\nfor neighbor in adj[node]:\n  if not visited: DFS(neighbor)'
        }
      />
    </div>
  )
}
