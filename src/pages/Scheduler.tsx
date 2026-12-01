import { useMemo, useState } from 'react'
import { Activity, Check, ChevronRight, CircleX, Clock3, Droplets, History, Layers3, Pause, Play, Sparkles, Timer, Undo2, Waves, Zap } from 'lucide-react'
import { CircularQueue } from '../algorithms/CircularQueue'
import { LinkedList } from '../algorithms/LinkedList'
import { Stack } from '../algorithms/Stack'
import { PriorityQueue } from '../algorithms/PriorityQueue'
import { createJobs, generateSchedule } from '../utils/scheduler'
import type { Farm, IrrigationJob, ResourceConfig, ScheduleResult } from '../types'
import { AlgorithmPanel } from '../components/AlgorithmPanel'
import { UrgencyBadge } from '../components/Badge'

interface Props { farms: Farm[] }
interface Snapshot { jobs: IrrigationJob[]; result: ScheduleResult | null }
const defaultResources: ResourceConfig = { water: 48000, pumps: 3, capacity: 2600, electricity: 8 }

export function Scheduler({ farms }: Props) {
  const [resources, setResources] = useState(defaultResources)
  const [result, setResult] = useState<ScheduleResult | null>(null)
  const [jobs, setJobs] = useState<IrrigationJob[]>([])
  const [active, setActive] = useState<string | null>(null)
  const [completed, setCompleted] = useState<IrrigationJob[]>([])
  const [completedList] = useState(() => new LinkedList<IrrigationJob>())
  const [undoStack] = useState(() => new Stack<Snapshot>())
  const [strategy, setStrategy] = useState<'priority' | 'fcfs'>('priority')
  const currentResult = result ?? { scheduled: [], unscheduled: [], waterAllocated: 0, hoursUsed: 0 }
  const priorityQueue = useMemo(() => new PriorityQueue(createJobs(farms)), [farms])
  const circular = useMemo(() => {
    const queue = new CircularQueue<IrrigationJob>(Math.max(6, resources.pumps * 2))
    currentResult.scheduled.forEach((job) => queue.enqueue(job))
    return queue
  }, [currentResult.scheduled, resources.pumps])
  const saveSnapshot = () => undoStack.push({ jobs: [...jobs], result: result ? { ...result, scheduled: [...result.scheduled], unscheduled: [...result.unscheduled] } : null })
  const generated = (config = resources) => {
    saveSnapshot()
    const next = generateSchedule(farms, config)
    setResult(next)
    setJobs([...next.scheduled, ...next.unscheduled])
    setActive(null)
  }
  const updateResource = (key: keyof ResourceConfig, value: number) => {
    const next = { ...resources, [key]: value }
    setResources(next)
    generated(next)
  }
  const startNext = () => {
    const next = jobs.find((job) => job.status === 'queued')
    if (!next) return
    setActive(next.id)
    setJobs(jobs.map((job) => job.id === next.id ? { ...job, status: 'active' } : job))
  }
  const complete = () => {
    if (!active) return
    const job = jobs.find((item) => item.id === active)
    if (!job) return
    const completedJob = { ...job, status: 'completed' as const }
    completedList.append(completedJob)
    setCompleted(completedList.values())
    setJobs(jobs.map((item) => item.id === active ? { ...item, status: 'completed' } : item))
    setActive(null)
  }
  const cancel = (id: string) => setJobs(jobs.map((job) => job.id === id ? { ...job, status: 'cancelled' } : job))
  const undo = () => {
    const previous = undoStack.pop()
    if (previous) { setJobs(previous.jobs); setResult(previous.result); setActive(null) }
  }
  const reset = () => { setResult(null); setJobs([]); completedList.clear(); setCompleted([]); setActive(null); undoStack.clear() }
  const activeJobs = jobs.filter((job) => job.status === 'queued' || job.status === 'active')
  const fcfsJobs = useMemo(() => createJobs(farms).slice(0, 6), [farms])
  const comparison = strategy === 'priority' ? currentResult.scheduled : fcfsJobs.slice(0, Math.max(3, Math.min(fcfsJobs.length, Math.floor(resources.water / 9000))))
  const avgWait = comparison.length ? Math.round(comparison.reduce((sum, job, index) => sum + index * job.duration, 0) / comparison.length * 10) / 10 : 0

  return <div className="page-body">
    <section className="scheduler-hero"><div><div className="eyebrow">CONSTRAINED OPTIMIZATION</div><h2>Turn farm urgency into action.</h2><p>The scheduler uses a max-heap to rank requests, then fits them through a circular pump queue within your live resource limits.</p></div><div className="hero-actions"><button className="secondary-button" onClick={undo} disabled={!undoStack.size}><Undo2 size={16} /> Undo last</button><button className="primary-button" onClick={() => generated()}><Sparkles size={16} /> Generate schedule</button></div></section>
    <div className="resource-controls panel"><div className="control-heading"><div><div className="eyebrow">RESOURCE CONSTRAINTS</div><h2>Schedule inputs</h2></div><span className="simulated-pill"><i /> What-if mode active</span></div><div className="control-grid"><label><span><Droplets size={15} /> Available water <b>{resources.water.toLocaleString()} L</b></span><input type="range" min="15000" max="70000" step="1000" value={resources.water} onChange={(event) => updateResource('water', Number(event.target.value))} /><div className="range-labels"><small>15k L</small><small>70k L</small></div></label><label><span><Zap size={15} /> Working pumps <b>{resources.pumps} units</b></span><input type="range" min="1" max="4" value={resources.pumps} onChange={(event) => updateResource('pumps', Number(event.target.value))} /><div className="range-labels"><small>1 pump</small><small>4 pumps</small></div></label><label><span><Clock3 size={15} /> Electricity window <b>{resources.electricity} hours</b></span><input type="range" min="2" max="16" value={resources.electricity} onChange={(event) => updateResource('electricity', Number(event.target.value))} /><div className="range-labels"><small>2 hrs</small><small>16 hrs</small></div></label><div className="capacity-box"><span>Pump capacity</span><b>{resources.capacity.toLocaleString()} L/hr</b><small>Shared operating assumption</small></div></div></div>
    <div className="capacity-range panel"><span><Zap size={15} /> Pump capacity <b>{resources.capacity.toLocaleString()} L/hr</b></span><input type="range" min="1200" max="5000" step="100" value={resources.capacity} onChange={(event) => updateResource('capacity', Number(event.target.value))} /></div>
    <div className="scheduler-stats"><div className="scheduler-stat"><span><Layers3 size={16} /> Scheduled</span><b>{currentResult.scheduled.length}</b><small>of {farms.length} farms</small></div><div className="scheduler-stat"><span><Droplets size={16} /> Water allocated</span><b>{(currentResult.waterAllocated / 1000).toFixed(1)}k <small>L</small></b><div className="mini-progress"><i style={{ width: `${Math.min(100, currentResult.waterAllocated / resources.water * 100)}%` }} /></div></div><div className="scheduler-stat"><span><Timer size={16} /> Operating time</span><b>{currentResult.hoursUsed}<small> hrs</small></b><small>Across {resources.pumps} pumps</small></div><div className="scheduler-stat"><span><CircleX size={16} /> Unscheduled</span><b className="red-text">{currentResult.unscheduled.length}</b><small>Resource limited</small></div></div>
    <div className="dashboard-grid scheduler-grid"><section className="panel heap-panel"><div className="panel-header"><div><div className="eyebrow">DATA STRUCTURE 01</div><h2>Priority queue <span className="tech-badge">MAX HEAP</span></h2><p>Higher score bubbles to the root and gets served first.</p></div><div className="comparisons"><b>{priorityQueue.comparisons}</b><span>comparisons</span></div></div><div className="heap-tree">{priorityQueue.values.slice(0, 7).map((item, index) => <div key={item.id} className={`heap-node level-${index === 0 ? 0 : index < 3 ? 1 : 2}`} style={{ left: `${index === 0 ? 50 : index === 1 ? 28 : index === 2 ? 72 : index === 3 ? 16 : index === 4 ? 39 : index === 5 ? 61 : 84}%` }}><b>{item.priority}</b><span>{item.id.replace('JOB-', '')}</span></div>)}</div><div className="heap-order">{priorityQueue.values.slice(0, 6).map((item, index) => <span key={item.id}><i>{index + 1}</i>{item.id}<b>{item.priority}</b></span>)}</div><div className="operation-log"><div className="eyebrow">OPERATION LOG</div>{priorityQueue.operations.slice(-4).map((operation) => <p key={operation}><Check size={13} /> {operation}</p>)}</div></section><section className="panel circular-panel"><div className="panel-header"><div><div className="eyebrow">DATA STRUCTURE 02</div><h2>Circular pump queue <span className="tech-badge lime">FIFO</span></h2><p>Jobs rotate through fixed pump slots.</p></div></div><div className="queue-slots">{circular.values().map((job, index) => <div className={`queue-slot ${job ? 'filled' : ''} ${circular.front() === job ? 'front' : ''} ${circular.rear() === job ? 'rear' : ''}`} key={index}><span>{String(index + 1).padStart(2, '0')}</span>{job ? <><b>{job.farmId.replace('FRM-', '')}</b><small>{job.duration}h</small></> : <em>empty</em>}</div>)}</div><div className="queue-actions"><button onClick={startNext} disabled={!activeJobs.length || !!active}><Play size={14} /> Start next</button><button onClick={complete} disabled={!active}><Check size={14} /> Complete job</button><button onClick={() => active && cancel(active)} disabled={!active}><Pause size={14} /> Cancel</button></div><div className="queue-status"><span>Front <b>{circular.front()?.farmId ?? '—'}</b></span><ChevronRight size={14} /><span>Rear <b>{circular.rear()?.farmId ?? '—'}</b></span><span className="active-job">{active ? `Active · ${active}` : 'Queue standing by'}</span></div></section></div>
    <div className="dashboard-grid scheduler-lower"><section className="panel jobs-panel"><div className="panel-header"><div><div className="eyebrow">LIVE DISPATCH BOARD</div><h2>Schedule allocation</h2></div><span className="status-chip"><i /> {result ? 'Schedule ready' : 'Awaiting generation'}</span></div>{!result ? <div className="empty-state"><div><Waves size={28} /></div><b>No schedule generated yet</b><span>Run the priority engine to allocate jobs against your resources.</span><button className="primary-button" onClick={() => generated()}>Generate first schedule</button></div> : <div className="job-list">{jobs.map((job) => <div className={`job-row ${job.status}`} key={job.id}><div className="job-rank">{job.status === 'completed' ? <Check size={14} /> : job.status === 'cancelled' ? <CircleX size={14} /> : <b>{job.priority}</b>}</div><div className="job-main"><b>{job.farmId} · {job.farmer}</b><span>{job.water.toLocaleString()} L <i /> {job.duration}h window <i /> requested {job.requestedAt}</span></div><UrgencyBadge urgency={job.priority >= 82 ? 'Critical' : job.priority >= 65 ? 'High' : job.priority >= 45 ? 'Medium' : 'Low'} /><span className={`job-status ${job.status}`}>{job.status}</span>{job.status === 'queued' && <button className="row-cancel" onClick={() => cancel(job.id)}>×</button>}</div>)}{currentResult.unscheduled.map((job) => <div className="job-row unscheduled" key={`un-${job.id}`}><div className="job-rank"><CircleX size={14} /></div><div className="job-main"><b>{job.farmId} · {job.farmer}</b><span>{job.water.toLocaleString()} L <i /> could not fit constraints</span></div><span className="job-status unscheduled">unscheduled</span></div>)}</div>}</section><section className="panel completed-panel"><div className="panel-header"><div><div className="eyebrow">LINKED LIST</div><h2>Completed jobs</h2></div><History size={17} className="muted-icon" /></div>{completed.length ? <div className="completed-list">{completed.map((job) => <div key={job.id}><span className="completed-dot"><Check size={12} /></span><div><b>{job.farmId}</b><span>{job.water.toLocaleString()} L delivered</span></div><small>done</small></div>)}</div> : <div className="empty-completed"><Activity size={21} /><span>Completed jobs append here as a singly linked list.</span></div>}</section></div>
    <section className="panel comparison-panel"><div className="comparison-heading"><div><div className="eyebrow">DEMONSTRATION 01</div><h2>FCFS vs priority scheduling</h2><p>See how ordering strategy changes the same constrained workload.</p></div><div className="segmented"><button className={strategy === 'priority' ? 'active' : ''} onClick={() => setStrategy('priority')}>Priority-based</button><button className={strategy === 'fcfs' ? 'active' : ''} onClick={() => setStrategy('fcfs')}>First come, first serve</button></div></div><div className="comparison-body"><div className="execution-order"><span>Execution order</span><div>{comparison.map((job, index) => <div className="execution-job" key={job.id}><i>{index + 1}</i><b>{job.farmId}</b><small>{job.priority}</small></div>)}</div></div><div className="comparison-metrics"><div><span>Average waiting time</span><b>{avgWait} <small>hrs</small></b></div><div><span>Completed farms</span><b>{comparison.length} <small>/ {farms.length}</small></b></div><div><span>Resource utilization</span><b>{resources.water ? Math.round((currentResult.waterAllocated / resources.water) * 100) : 0}<small>%</small></b></div></div></div></section>
    <AlgorithmPanel name="Binary heap priority queue" input="10 farm requests" operation={priorityQueue.operations[priorityQueue.operations.length - 1] ?? 'Awaiting insert'} steps={['Compare request with its parent node', 'Swap while child priority is greater', 'Extract root and heapify downward']} time="O(log n)" space="O(n)" code={'insert(job):\n  heap.push(job)\n  while parent < child:\n    swap(parent, child)\nextractMax():\n  root = heap[0]\n  heapifyDown()'} />
    <AlgorithmPanel name="Circular queue + undo stack" input="Pump job slots" operation={`Front: ${circular.front()?.farmId ?? 'empty'}`} steps={['Advance rear with modulo capacity', 'Dequeue from front in FIFO order', 'Push snapshot before schedule mutation']} time="O(1)" space="O(n)" code={'enqueue(job):\n  rear = (rear + 1) % capacity\n  slots[rear] = job\nundo():\n  restore(stack.pop())'} />
  </div>
}
