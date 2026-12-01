import type { Farm, Urgency } from '../types'

const stages: { [key: string]: number } = { 'Tillering': 12, 'Grand growth': 18, 'Maturity': 8 }
export function calculatePriority(input: Pick<Farm, 'moisture' | 'temperature' | 'stage' | 'lastIrrigation' | 'rainfall'>) {
  const days = Math.max(0, Math.round((Date.now() - new Date(input.lastIrrigation).getTime()) / 86400000))
  const moistureRisk = Math.max(0, 52 - input.moisture) * 1.2
  const heatRisk = Math.max(0, input.temperature - 25) * 1.4
  const dryDays = Math.min(24, days * 3.4)
  const rainBuffer = Math.min(18, input.rainfall * 0.45)
  const score = Math.max(0, Math.min(100, Math.round(moistureRisk + heatRisk + dryDays + (stages[input.stage] ?? 10) - rainBuffer)))
  const urgency: Urgency = score >= 82 ? 'Critical' : score >= 65 ? 'High' : score >= 45 ? 'Medium' : 'Low'
  return { score, urgency, days }
}

export function withPriority(farm: Farm): Farm { const result = calculatePriority(farm); return { ...farm, priorityScore: result.score, urgency: result.urgency } }
