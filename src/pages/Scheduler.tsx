import { useMemo, useState } from 'react'
import {
  Activity,
  Check,
  ChevronRight,
  CircleX,
  Clock3,
  Droplets,
  History,
  Layers3,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Undo2,
  Waves,
  Zap,
} from 'lucide-react'
import { CircularQueue } from '../algorithms/CircularQueue'
import { LinkedList } from '../algorithms/LinkedList'
import { PriorityQueue } from '../algorithms/PriorityQueue'
import { Stack } from '../algorithms/Stack'
import { AlgorithmPanel } from '../components/AlgorithmPanel'
import { UrgencyBadge } from '../components/Badge'
import type { Farm, IrrigationJob, ResourceConfig, ScheduleResult } from '../types'
import {
  computeScheduleMetrics,
  createJobs,
  generateFcfsSchedule,
  generateSchedule,
} from '../utils/scheduler'

interface Props {
  farms: Farm[]
}

interface Snapshot {
  jobs: IrrigationJob[]
  result: ScheduleResult | null
  active: string | null
  completed: IrrigationJob[]
  circular: CircularQueue<IrrigationJob>
  waitingOverflow: IrrigationJob[]
}

const defaultResources: ResourceConfig = {
  water: 48000,
  pumps: 3,
  capacity: 2600,
  electricity: 8,
}

function buildCircularBuffer(scheduled: IrrigationJob[], pumps: number) {
  const capacity = Math.max(6, pumps * 2)
  const queue = new CircularQueue<IrrigationJob>(capacity)
  const overflow: IrrigationJob[] = []
  scheduled.forEach((job) => {
    if (!queue.enqueue(job)) overflow.push(job)
  })
  return { queue, overflow }
}

export function Scheduler({ farms }: Props) {
  const [resources, setResources] = useState(defaultResources)
  const [result, setResult] = useState<ScheduleResult | null>(null)
  const [jobs, setJobs] = useState<IrrigationJob[]>([])
  const [active, setActive] = useState<string | null>(null)
  const [completed, setCompleted] = useState<IrrigationJob[]>([])
  const [waitingOverflow, setWaitingOverflow] = useState<IrrigationJob[]>([])
  const [circular, setCircular] = useState(() => new CircularQueue<IrrigationJob>(6))
  const [completedList] = useState(() => new LinkedList<IrrigationJob>())
  const [undoStack] = useState(() => new Stack<Snapshot>())
  const [undoCount, setUndoCount] = useState(0)
  const [strategy, setStrategy] = useState<'priority' | 'fcfs'>('priority')

  const currentResult = result ?? {
    scheduled: [],
    unscheduled: [],
    waterAllocated: 0,
    hoursUsed: 0,
  }

  const priorityQueue = useMemo(() => new PriorityQueue(createJobs(farms, resources.capacity)), [farms, resources.capacity])

  const saveSnapshot = () => {
    undoStack.push({
      jobs: [...jobs],
      result: result
        ? {
            ...result,
            scheduled: [...result.scheduled],
            unscheduled: [...result.unscheduled],
          }
        : null,
      active,
      completed: [...completed],
      circular: circular.clone(),
      waitingOverflow: [...waitingOverflow],
    })
    setUndoCount(undoStack.size)
  }

  const generated = (config = resources) => {
    saveSnapshot()
    const next = generateSchedule(farms, config)
    const { queue, overflow } = buildCircularBuffer(next.scheduled, config.pumps)
    setResult(next)
    setJobs(next.scheduled)
    setCircular(queue)
    setWaitingOverflow(overflow)
    setActive(null)
  }

  const updateResource = (key: keyof ResourceConfig, value: number) => {
    const next = { ...resources, [key]: value }
    setResources(next)
    generated(next)
  }

  const startNext = () => {
    const frontJob = circular.front()
    if (!frontJob || active) return
    saveSnapshot()
    setActive(frontJob.id)
    setJobs(jobs.map((job) => (job.id === frontJob.id ? { ...job, status: 'active' } : job)))
  }

  const advanceQueueAfterFront = (nextStatus: 'completed' | 'cancelled') => {
    const frontJob = circular.front()
    const targetId = active ?? frontJob?.id
    if (!targetId) return
    saveSnapshot()

    const nextQueue = circular.clone()
    const dequeued = nextQueue.dequeue()
    const remainingOverflow = [...waitingOverflow]
    if (remainingOverflow.length > 0 && !nextQueue.isFull()) {
      const nextWaiting = remainingOverflow.shift()!
      nextQueue.enqueue(nextWaiting)
    }

    const updatedJob = jobs.find((item) => item.id === targetId) ?? dequeued
    if (nextStatus === 'completed' && updatedJob) {
      const completedJob = { ...updatedJob, status: 'completed' as const }
      completedList.append(completedJob)
      setCompleted(completedList.values())
    }

    setJobs(jobs.map((item) => (item.id === targetId ? { ...item, status: nextStatus } : item)))
    setCircular(nextQueue)
    setWaitingOverflow(remainingOverflow)
    setActive(null)
  }

  const cancel = (id: string) => {
    if (circular.front()?.id === id) {
      advanceQueueAfterFront('cancelled')
      return
    }
    saveSnapshot()
    const remaining = circular.orderedValues().filter((item) => item.id !== id)
    const nextOverflow = waitingOverflow.filter((item) => item.id !== id)
    const nextQueue = new CircularQueue<IrrigationJob>(circular.capacity)
    remaining.forEach((item) => nextQueue.enqueue(item))
    while (nextOverflow.length > 0 && !nextQueue.isFull()) {
      nextQueue.enqueue(nextOverflow.shift()!)
    }
    setCircular(nextQueue)
    setWaitingOverflow(nextOverflow)
    setJobs(jobs.map((job) => (job.id === id ? { ...job, status: 'cancelled' } : job)))
    if (active === id) setActive(null)
  }

  const undo = () => {
    const previous = undoStack.pop()
    setUndoCount(undoStack.size)
    if (!previous) return
    setJobs(previous.jobs)
    setResult(previous.result)
    setActive(previous.active)
    completedList.replaceAll(previous.completed)
    setCompleted(completedList.values())
    setCircular(previous.circular)
    setWaitingOverflow(previous.waitingOverflow)
  }

  const reset = () => {
    setResult(null)
    setJobs([])
    completedList.clear()
    setCompleted([])
    setActive(null)
    setWaitingOverflow([])
    setCircular(new CircularQueue<IrrigationJob>(Math.max(6, resources.pumps * 2)))
    undoStack.clear()
    setUndoCount(0)
  }

  const livePrioritySchedule = useMemo(
    () => (result ? result : generateSchedule(farms, resources)),
    [result, farms, resources],
  )
  const liveFcfsSchedule = useMemo(() => generateFcfsSchedule(farms, resources), [farms, resources])
  const comparedSchedule = strategy === 'priority' ? livePrioritySchedule : liveFcfsSchedule
  const comparisonMetrics = useMemo(
    () => computeScheduleMetrics(comparedSchedule, resources.water),
    [comparedSchedule, resources.water],
  )

  return (
    <div className="page-body">
      <section className="scheduler-hero">
        <div>
          <div className="eyebrow">CONSTRAINED OPTIMIZATION</div>
          <h2>Turn farm urgency into action.</h2>
          <p>
            The scheduler uses a max-heap to rank requests, then rotates them through a bounded
            circular pump queue within your live resource limits.
          </p>
        </div>
        <div className="hero-actions">
          <button type="button" className="secondary-button" onClick={undo} disabled={!undoCount}>
            <Undo2 size={16} aria-hidden="true" /> Undo ({undoCount})
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={reset}
            disabled={!result && !completed.length && !undoCount}
          >
            <RotateCcw size={16} aria-hidden="true" /> Reset
          </button>
          <button type="button" className="primary-button" onClick={() => generated()}>
            <Sparkles size={16} aria-hidden="true" /> Generate schedule
          </button>
        </div>
      </section>

      <div className="resource-controls panel">
        <div className="control-heading">
          <div>
            <div className="eyebrow">RESOURCE CONSTRAINTS</div>
            <h2>Schedule inputs</h2>
          </div>
          <span className="simulated-pill">
            <i aria-hidden="true" /> What-if mode active
          </span>
        </div>
        <div className="control-grid">
          <label>
            <span>
              <Droplets size={15} aria-hidden="true" /> Available water{' '}
              <b>{resources.water.toLocaleString()} L</b>
            </span>
            <input
              type="range"
              min="15000"
              max="70000"
              step="1000"
              value={resources.water}
              onChange={(event) => updateResource('water', Number(event.target.value))}
            />
            <div className="range-labels">
              <small>15k L</small>
              <small>70k L</small>
            </div>
          </label>
          <label>
            <span>
              <Zap size={15} aria-hidden="true" /> Working pumps <b>{resources.pumps} units</b>
            </span>
            <input
              type="range"
              min="1"
              max="4"
              value={resources.pumps}
              onChange={(event) => updateResource('pumps', Number(event.target.value))}
            />
            <div className="range-labels">
              <small>1 pump</small>
              <small>4 pumps</small>
            </div>
          </label>
          <label>
            <span>
              <Clock3 size={15} aria-hidden="true" /> Electricity window{' '}
              <b>{resources.electricity} hours</b>
            </span>
            <input
              type="range"
              min="2"
              max="16"
              value={resources.electricity}
              onChange={(event) => updateResource('electricity', Number(event.target.value))}
            />
            <div className="range-labels">
              <small>2 hrs</small>
              <small>16 hrs</small>
            </div>
          </label>
          <div className="capacity-box">
            <span>Pump capacity</span>
            <b>{resources.capacity.toLocaleString()} L/hr</b>
            <small>Shared operating assumption</small>
          </div>
        </div>
      </div>

      <div className="capacity-range panel">
        <span>
          <Zap size={15} aria-hidden="true" /> Pump capacity <b>{resources.capacity.toLocaleString()} L/hr</b>
        </span>
        <input
          type="range"
          aria-label="Pump capacity in liters per hour"
          min="1200"
          max="5000"
          step="100"
          value={resources.capacity}
          onChange={(event) => updateResource('capacity', Number(event.target.value))}
        />
      </div>

      <div className="scheduler-stats">
        <div className="scheduler-stat">
          <span>
            <Layers3 size={16} aria-hidden="true" /> Scheduled
          </span>
          <b>{currentResult.scheduled.length}</b>
          <small>of {farms.length} farms</small>
        </div>
        <div className="scheduler-stat">
          <span>
            <Droplets size={16} aria-hidden="true" /> Water allocated
          </span>
          <b>
            {(currentResult.waterAllocated / 1000).toFixed(1)}k <small>L</small>
          </b>
          <div className="mini-progress" aria-hidden="true">
            <i style={{ width: `${Math.min(100, (currentResult.waterAllocated / resources.water) * 100)}%` }} />
          </div>
        </div>
        <div className="scheduler-stat">
          <span>
            <Timer size={16} aria-hidden="true" /> Operating time
          </span>
          <b>
            {currentResult.hoursUsed}
            <small> hrs</small>
          </b>
          <small>
            Limit {resources.electricity * resources.pumps} hrs ({resources.pumps} pumps)
          </small>
        </div>
        <div className="scheduler-stat">
          <span>
            <CircleX size={16} aria-hidden="true" /> Unscheduled
          </span>
          <b className="red-text">{currentResult.unscheduled.length}</b>
          <small>Resource limited</small>
        </div>
      </div>

      <div className="dashboard-grid scheduler-grid">
        <section className="panel heap-panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">DATA STRUCTURE 01</div>
              <h2>
                Priority queue <span className="tech-badge">MAX HEAP</span>
              </h2>
              <p>Higher score bubbles to the root and gets served first.</p>
            </div>
            <div className="comparisons">
              <b>{priorityQueue.comparisons}</b>
              <span>comparisons</span>
            </div>
          </div>
          <div className="heap-tree">
            {priorityQueue.values.slice(0, 7).map((item, index) => (
              <div
                key={item.id}
                className={`heap-node level-${index === 0 ? 0 : index < 3 ? 1 : 2}`}
                style={{
                  left: `${
                    index === 0
                      ? 50
                      : index === 1
                        ? 28
                        : index === 2
                          ? 72
                          : index === 3
                            ? 16
                            : index === 4
                              ? 39
                              : index === 5
                                ? 61
                                : 84
                  }%`,
                }}
              >
                <b>{item.priority}</b>
                <span>{item.id.replace('JOB-', '')}</span>
              </div>
            ))}
          </div>
          <div className="heap-order">
            {priorityQueue.values.slice(0, 6).map((item, index) => (
              <span key={item.id}>
                <i>{index + 1}</i>
                {item.id}
                <b>{item.priority}</b>
              </span>
            ))}
          </div>
          <div className="operation-log">
            <div className="eyebrow">OPERATION LOG</div>
            {priorityQueue.operations.slice(-4).map((operation, idx) => (
              <p key={`${operation}-${idx}`}>
                <Check size={13} aria-hidden="true" /> {operation}
              </p>
            ))}
          </div>
        </section>

        <section className="panel circular-panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">DATA STRUCTURE 02</div>
              <h2>
                Circular pump queue <span className="tech-badge lime">FIFO</span>
              </h2>
              <p>
                Jobs dequeue from front and wrap modulo {circular.capacity}.
                {waitingOverflow.length > 0 ? ` (${waitingOverflow.length} waiting)` : ''}
              </p>
            </div>
          </div>
          <div className="queue-slots">
            {circular.values().map((job, index) => {
              const isFront = circular.frontSlot === index
              const isRear = circular.rearSlot === index
              const isRunning = Boolean(job && active === job.id)
              return (
                <div
                  className={`queue-slot ${job ? 'filled' : ''} ${isFront ? 'front' : ''} ${isRear ? 'rear' : ''} ${isRunning ? 'running' : ''}`}
                  key={index}
                >
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  {job ? (
                    <>
                      <b>{job.farmId.replace('FRM-', '')}</b>
                      <small>{isRunning ? 'ACTIVE' : `${job.duration}h`}</small>
                    </>
                  ) : (
                    <em>empty</em>
                  )}
                </div>
              )
            })}
          </div>
          <div className="queue-actions">
            <button type="button" onClick={startNext} disabled={circular.isEmpty() || !!active}>
              <Play size={14} aria-hidden="true" /> Start next
            </button>
            <button
              type="button"
              onClick={() => advanceQueueAfterFront('completed')}
              disabled={!active}
            >
              <Check size={14} aria-hidden="true" /> Complete job
            </button>
            <button
              type="button"
              onClick={() => advanceQueueAfterFront('cancelled')}
              disabled={!active}
            >
              <Pause size={14} aria-hidden="true" /> Cancel
            </button>
          </div>
          <div className="queue-status">
            <span>
              Front [{circular.frontSlot >= 0 ? circular.frontSlot + 1 : '—'}]{' '}
              <b>{circular.front()?.farmId ?? '—'}</b>
            </span>
            <ChevronRight size={14} aria-hidden="true" />
            <span>
              Rear [{circular.rearSlot >= 0 ? circular.rearSlot + 1 : '—'}]{' '}
              <b>{circular.rear()?.farmId ?? '—'}</b>
            </span>
            <span className="active-job">{active ? `Active · ${active}` : 'Queue standing by'}</span>
          </div>
        </section>
      </div>

      <div className="dashboard-grid scheduler-lower">
        <section className="panel jobs-panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">LIVE DISPATCH BOARD</div>
              <h2>Schedule allocation</h2>
            </div>
            <span className="status-chip">
              <i aria-hidden="true" /> {result ? 'Schedule ready' : 'Awaiting generation'}
            </span>
          </div>

          {!result ? (
            <div className="empty-state">
              <div aria-hidden="true">
                <Waves size={28} />
              </div>
              <b>No schedule generated yet</b>
              <span>Run the priority engine to allocate jobs against your resources.</span>
              <button type="button" className="primary-button" onClick={() => generated()}>
                Generate first schedule
              </button>
            </div>
          ) : (
            <div className="job-list">
              {jobs.map((job) => (
                <div className={`job-row ${job.status}`} key={job.id}>
                  <div className="job-rank">
                    {job.status === 'completed' ? (
                      <Check size={14} aria-hidden="true" />
                    ) : job.status === 'cancelled' ? (
                      <CircleX size={14} aria-hidden="true" />
                    ) : (
                      <b>{job.priority}</b>
                    )}
                  </div>
                  <div className="job-main">
                    <b>
                      {job.farmId} · {job.farmer}
                    </b>
                    <span>
                      {job.water.toLocaleString()} L <i aria-hidden="true" /> {job.duration}h window{' '}
                      <i aria-hidden="true" /> requested {job.requestedAt}
                    </span>
                  </div>
                  <UrgencyBadge
                    urgency={
                      job.priority >= 82
                        ? 'Critical'
                        : job.priority >= 65
                          ? 'High'
                          : job.priority >= 45
                            ? 'Medium'
                            : 'Low'
                    }
                  />
                  <span className={`job-status ${job.status}`}>{job.status}</span>
                  {job.status === 'queued' && (
                    <button
                      type="button"
                      className="row-cancel"
                      aria-label={`Cancel ${job.farmId}`}
                      onClick={() => cancel(job.id)}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}

              {currentResult.unscheduled.map((job) => (
                <div className="job-row unscheduled" key={`un-${job.id}`}>
                  <div className="job-rank">
                    <CircleX size={14} aria-hidden="true" />
                  </div>
                  <div className="job-main">
                    <b>
                      {job.farmId} · {job.farmer}
                    </b>
                    <span>
                      {job.water.toLocaleString()} L <i aria-hidden="true" /> could not fit
                      constraints ({job.priority} priority)
                    </span>
                  </div>
                  <span className="job-status unscheduled">unscheduled</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel completed-panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">LINKED LIST</div>
              <h2>Completed jobs</h2>
            </div>
            <History size={17} className="muted-icon" aria-hidden="true" />
          </div>
          {completed.length ? (
            <div className="completed-list">
              {completed.map((job) => (
                <div key={job.id}>
                  <span className="completed-dot" aria-hidden="true">
                    <Check size={12} />
                  </span>
                  <div>
                    <b>{job.farmId}</b>
                    <span>{job.water.toLocaleString()} L delivered</span>
                  </div>
                  <small>done</small>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-completed">
              <Activity size={21} aria-hidden="true" />
              <span>Completed jobs append here as a singly linked list.</span>
            </div>
          )}
        </section>
      </div>

      <section className="panel comparison-panel">
        <div className="comparison-heading">
          <div>
            <div className="eyebrow">DEMONSTRATION 01</div>
            <h2>FCFS vs priority scheduling</h2>
            <p>
              Both strategies run under identical constraints ({resources.water.toLocaleString()} L
              water, {resources.electricity * resources.pumps} pump-hours).
            </p>
          </div>
          <div className="segmented" role="group" aria-label="Scheduling strategy comparison">
            <button
              type="button"
              className={strategy === 'priority' ? 'active' : ''}
              onClick={() => setStrategy('priority')}
            >
              Priority-based
            </button>
            <button
              type="button"
              className={strategy === 'fcfs' ? 'active' : ''}
              onClick={() => setStrategy('fcfs')}
            >
              First come, first serve
            </button>
          </div>
        </div>
        <div className="comparison-body">
          <div className="execution-order">
            <span>Execution order</span>
            <div>
              {comparedSchedule.scheduled.map((job, index) => (
                <div className="execution-job" key={job.id}>
                  <i>{index + 1}</i>
                  <b>{job.farmId}</b>
                  <small>{job.priority}</small>
                </div>
              ))}
            </div>
          </div>
          <div className="comparison-metrics">
            <div>
              <span>Average waiting time</span>
              <b>
                {comparisonMetrics.avgWaitHours} <small>hrs</small>
              </b>
            </div>
            <div>
              <span>Critical / high served</span>
              <b>
                {comparisonMetrics.highUrgencyServed} <small>farms</small>
              </b>
            </div>
            <div>
              <span>Water utilization</span>
              <b>
                {comparisonMetrics.waterUtilizationPct}
                <small>%</small>
              </b>
            </div>
          </div>
        </div>
      </section>

      <AlgorithmPanel
        name="Binary heap priority queue"
        input={`${farms.length} farm requests`}
        operation={priorityQueue.operations[priorityQueue.operations.length - 1] ?? 'Awaiting insert'}
        steps={[
          'Compare request with its parent node',
          'Swap while child priority is greater',
          'Extract root and heapify downward',
        ]}
        time="O(log n)"
        space="O(n)"
        code={
          'insert(job):\n  heap.push(job)\n  while parent < child:\n    swap(parent, child)\nextractMax():\n  root = heap[0]\n  heapifyDown()'
        }
      />

      <AlgorithmPanel
        name="Circular queue + undo stack"
        input={`${circular.capacity} pump job slots`}
        operation={`Front: ${circular.front()?.farmId ?? 'empty'} · Undo depth: ${undoCount}`}
        steps={[
          'Advance rear with (rear + 1) % capacity on enqueue',
          'Dequeue from front in FIFO order and pull next overflow job',
          'Push full immutable snapshot to Stack before schedule mutation',
        ]}
        time="O(1)"
        space="O(n)"
        code={
          'enqueue(job):\n  rear = (rear + 1) % capacity\n  slots[rear] = job\nundo():\n  restore(stack.pop())'
        }
      />
    </div>
  )
}
