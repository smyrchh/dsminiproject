import type { Farm, Urgency } from '../types'

const stages: { [key: string]: number } = {
  Tillering: 12,
  'Grand growth': 18,
  Maturity: 8,
}

export interface PriorityBreakdown {
  score: number
  urgency: Urgency
  days: number
  moistureRisk: number
  heatRisk: number
  dryDays: number
  stageWeight: number
  rainBuffer: number
}

/** Parses YYYY-MM-DD as a local calendar date to avoid UTC midnight off-by-one drift. */
function parseCalendarDayMs(dateStr: string, referenceDate = new Date()): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim())
  const todayMs = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  ).getTime()

  if (!match) {
    const parsed = new Date(dateStr).getTime()
    return Number.isNaN(parsed) ? todayMs : parsed
  }

  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  return new Date(year, month, day).getTime()
}

export function explainPriority(
  input: Pick<Farm, 'moisture' | 'temperature' | 'stage' | 'lastIrrigation' | 'rainfall'>,
  referenceDate = new Date(),
): PriorityBreakdown {
  const todayMs = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  ).getTime()
  const lastMs = parseCalendarDayMs(input.lastIrrigation, referenceDate)
  const days = Math.max(0, Math.round((todayMs - lastMs) / 86400000))
  const moistureRiskRaw = Math.max(0, 52 - input.moisture) * 1.2
  const heatRiskRaw = Math.max(0, input.temperature - 25) * 1.4
  const dryDaysRaw = Math.min(24, days * 3.4)
  const stageWeight = stages[input.stage] ?? 10
  const rainBufferRaw = Math.min(18, input.rainfall * 0.45)
  const moistureRisk = Math.round(moistureRiskRaw * 10) / 10
  const heatRisk = Math.round(heatRiskRaw * 10) / 10
  const dryDays = Math.round(dryDaysRaw * 10) / 10
  const rainBuffer = Math.round(rainBufferRaw * 10) / 10
  const score = Math.max(
    0,
    Math.min(100, Math.round(moistureRiskRaw + heatRiskRaw + dryDaysRaw + stageWeight - rainBufferRaw)),
  )
  const urgency: Urgency =
    score >= 82 ? 'Critical' : score >= 65 ? 'High' : score >= 45 ? 'Medium' : 'Low'

  return { score, urgency, days, moistureRisk, heatRisk, dryDays, stageWeight, rainBuffer }
}

export function calculatePriority(
  input: Pick<Farm, 'moisture' | 'temperature' | 'stage' | 'lastIrrigation' | 'rainfall'>,
  referenceDate = new Date(),
) {
  const { score, urgency, days } = explainPriority(input, referenceDate)
  return { score, urgency, days }
}

export function withPriority(farm: Farm): Farm {
  const result = calculatePriority(farm)
  return { ...farm, priorityScore: result.score, urgency: result.urgency }
}
