import { PriorityQueue } from '../algorithms/PriorityQueue'
import type { Farm, IrrigationJob, ResourceConfig, ScheduleResult } from '../types'

export function createJobs(farms: Farm[], capacity = 2600) { return farms.map((farm, index): IrrigationJob => ({ id: `JOB-${String(index + 1).padStart(2, '0')}`, farmId: farm.id, farmer: farm.farmer, priority: farm.priorityScore, water: farm.waterNeed, duration: Math.max(1, Math.round(farm.waterNeed / capacity)), requestedAt: `06:${String(15 + index * 7).padStart(2, '0')}`, status: 'queued' })) }
export function generateSchedule(farms: Farm[], resources: ResourceConfig): ScheduleResult {
  const queue = new PriorityQueue<IrrigationJob>(); createJobs(farms, resources.capacity).forEach((job) => queue.insert(job));
  const scheduled: IrrigationJob[] = []; const unscheduled: IrrigationJob[] = []; let water = 0; let hours = 0
  let current = queue.extractMax()
  while (current) { const canFitWater = water + current.water <= resources.water; const canFitTime = hours + current.duration <= resources.electricity * Math.max(1, resources.pumps); if (canFitWater && canFitTime) { scheduled.push({ ...current, status: 'queued' }); water += current.water; hours += current.duration } else unscheduled.push(current); current = queue.extractMax() }
  return { scheduled, unscheduled, waterAllocated: water, hoursUsed: hours }
}
