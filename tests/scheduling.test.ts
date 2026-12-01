import assert from 'node:assert/strict'
import test from 'node:test'
import { initialFarms } from '../src/data/farms'
import { calculatePriority, explainPriority } from '../src/utils/irrigationEngine'
import {
  computeScheduleMetrics,
  createJobs,
  generateFcfsSchedule,
  generateSchedule,
} from '../src/utils/scheduler'

test('irrigationEngine avoids timezone day drift and returns consistent breakdown', () => {
  const ref = new Date(2026, 11, 1, 23, 50, 0) // Dec 1 2026 23:50 local
  const result = explainPriority(
    {
      moisture: 23,
      temperature: 35,
      stage: 'Grand growth',
      lastIrrigation: '2026-11-24',
      rainfall: 3,
    },
    ref,
  )

  assert.equal(result.days, 7)
  assert.equal(result.urgency, 'Critical')
  assert.ok(result.score >= 82 && result.score <= 100)

  const compact = calculatePriority(
    {
      moisture: 23,
      temperature: 35,
      stage: 'Grand growth',
      lastIrrigation: '2026-11-24',
      rainfall: 3,
    },
    ref,
  )
  assert.equal(compact.score, result.score)
})

test('createJobs generates valid HH:MM request timestamps beyond index 7', () => {
  const jobs = createJobs(initialFarms)
  assert.equal(jobs.length, initialFarms.length)
  jobs.forEach((job) => {
    const [hh, mm] = job.requestedAt.split(':').map(Number)
    assert.ok(hh >= 6 && hh < 24)
    assert.ok(mm >= 0 && mm < 60, `invalid minute in ${job.requestedAt}`)
  })
})

test('Priority schedule captures higher urgency coverage than FCFS under resource constraints', () => {
  const constrained = { water: 28000, pumps: 2, capacity: 2600, electricity: 6 }
  const priorityResult = generateSchedule(initialFarms, constrained)
  const fcfsResult = generateFcfsSchedule(initialFarms, constrained)

  assert.ok(priorityResult.waterAllocated <= constrained.water)
  assert.ok(priorityResult.hoursUsed <= constrained.pumps * constrained.electricity)
  assert.ok(fcfsResult.waterAllocated <= constrained.water)

  const priorityMetrics = computeScheduleMetrics(priorityResult, constrained.water)
  const fcfsMetrics = computeScheduleMetrics(fcfsResult, constrained.water)

  assert.ok(priorityMetrics.highUrgencyServed >= fcfsMetrics.highUrgencyServed)
  assert.ok(priorityMetrics.totalPriorityScore >= fcfsMetrics.totalPriorityScore)
})
