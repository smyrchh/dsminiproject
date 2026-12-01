export type Urgency = 'Critical' | 'High' | 'Medium' | 'Low'
export type Page = 'overview' | 'farms' | 'scheduler' | 'network'

export interface Farm {
  id: string
  farmer: string
  area: number
  soil: string
  stage: string
  moisture: number
  temperature: number
  lastIrrigation: string
  rainfall: number
  urgency: Urgency
  priorityScore: number
  waterNeed: number
  notes: string
}

export interface IrrigationJob {
  id: string
  farmId: string
  farmer: string
  priority: number
  water: number
  duration: number
  requestedAt: string
  status: 'queued' | 'active' | 'completed' | 'cancelled'
}

export interface ResourceConfig {
  water: number
  pumps: number
  capacity: number
  electricity: number
}

export interface ScheduleResult {
  scheduled: IrrigationJob[]
  unscheduled: IrrigationJob[]
  waterAllocated: number
  hoursUsed: number
}

export interface NetworkNode {
  id: string
  label: string
  type: 'reservoir' | 'pump' | 'farm' | 'junction'
  x: number
  y: number
}

export interface NetworkEdge {
  from: string
  to: string
}
