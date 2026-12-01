import { PriorityQueue } from '../algorithms/PriorityQueue'
import type { Farm, IrrigationJob, ResourceConfig, ScheduleResult } from '../types'

export interface ScheduleComparisonMetrics {
  avgWaitHours: number
  highUrgencyServed: number
  totalPriorityScore: number
  waterUtilizationPct: number
  completedCount: number
}

export function createJobs(farms: Farm[], capacity = 2600): IrrigationJob[] {
  return farms.map((farm, index): IrrigationJob => {
    const minutesOffset = 15 + index * 7
    const hour = 6 + Math.floor(minutesOffset / 60)
    const minute = minutesOffset % 60
    return {
      id: `JOB-${String(index + 1).padStart(2, '0')}`,
      farmId: farm.id,
      farmer: farm.farmer,
      priority: farm.priorityScore,
      water: farm.waterNeed,
      duration: Math.max(1, Math.round(farm.waterNeed / Math.max(1, capacity))),
      requestedAt: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      status: 'queued',
    }
  })
}

function allocateWithinConstraints(jobsInOrder: IrrigationJob[], resources: ResourceConfig): ScheduleResult {
  const scheduled: IrrigationJob[] = []
  const unscheduled: IrrigationJob[] = []
  const maxPumpHours = resources.electricity * Math.max(1, resources.pumps)
  let water = 0
  let hours = 0

  for (const job of jobsInOrder) {
    const canFitWater = water + job.water <= resources.water
    const canFitTime = hours + job.duration <= maxPumpHours
    if (canFitWater && canFitTime) {
      scheduled.push({ ...job, status: 'queued' })
      water += job.water
      hours += job.duration
    } else {
      unscheduled.push({ ...job, status: 'queued' })
    }
  }

  return { scheduled, unscheduled, waterAllocated: water, hoursUsed: hours }
}

/** Max-heap priority scheduler: serves highest-urgency farms first under water & pump-hour limits. */
export function generateSchedule(farms: Farm[], resources: ResourceConfig): ScheduleResult {
  const queue = new PriorityQueue<IrrigationJob>()
  createJobs(farms, resources.capacity).forEach((job) => queue.insert(job))
  const ordered: IrrigationJob[] = []
  let current = queue.extractMax()
  while (current) {
    ordered.push(current)
    current = queue.extractMax()
  }
  return allocateWithinConstraints(ordered, resources)
}

/** First-Come, First-Served baseline scheduler using identical water and pump-hour limits. */
export function generateFcfsSchedule(farms: Farm[], resources: ResourceConfig): ScheduleResult {
  return allocateWithinConstraints(createJobs(farms, resources.capacity), resources)
}

export function computeScheduleMetrics(
  result: ScheduleResult,
  availableWater: number,
): ScheduleComparisonMetrics {
  const count = result.scheduled.length
  const totalWait = result.scheduled.reduce(
    (acc, job) => {
      const waitSum = acc.waitSum + acc.elapsed
      return { waitSum, elapsed: acc.elapsed + job.duration }
    },
    { waitSum: 0, elapsed: 0 },
  ).waitSum

  return {
    avgWaitHours: count ? Math.round((totalWait / count) * 10) / 10 : 0,
    highUrgencyServed: result.scheduled.filter((job) => job.priority >= 65).length,
    totalPriorityScore: result.scheduled.reduce((sum, job) => sum + job.priority, 0),
    waterUtilizationPct: availableWater
      ? Math.round((result.waterAllocated / availableWater) * 100)
      : 0,
    completedCount: count,
  }
}
