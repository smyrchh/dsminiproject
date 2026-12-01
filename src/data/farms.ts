import type { Farm } from '../types'

export const initialFarms: Farm[] = [
  { id: 'FRM-001', farmer: 'Arjun Patil', area: 18.5, soil: 'Black cotton', stage: 'Grand growth', moisture: 31, temperature: 33, lastIrrigation: '2026-11-27', rainfall: 12, urgency: 'High', priorityScore: 79, waterNeed: 7400, notes: 'North block showing early leaf curl.' },
  { id: 'FRM-002', farmer: 'Meera Deshmukh', area: 22, soil: 'Loamy', stage: 'Tillering', moisture: 44, temperature: 29, lastIrrigation: '2026-11-29', rainfall: 28, urgency: 'Medium', priorityScore: 57, waterNeed: 8800, notes: 'Stable crop canopy.' },
  { id: 'FRM-003', farmer: 'Sanjay Jadhav', area: 15.5, soil: 'Alluvial', stage: 'Maturity', moisture: 19, temperature: 36, lastIrrigation: '2026-11-25', rainfall: 5, urgency: 'Critical', priorityScore: 94, waterNeed: 6200, notes: 'Severe moisture deficit near pump 2.' },
  { id: 'FRM-004', farmer: 'Kavita Shinde', area: 12.8, soil: 'Red loam', stage: 'Grand growth', moisture: 52, temperature: 27, lastIrrigation: '2026-11-30', rainfall: 42, urgency: 'Low', priorityScore: 33, waterNeed: 5100, notes: 'Rainfall expected within 24 hours.' },
  { id: 'FRM-005', farmer: 'Rohit More', area: 26.2, soil: 'Black cotton', stage: 'Tillering', moisture: 27, temperature: 34, lastIrrigation: '2026-11-26', rainfall: 9, urgency: 'High', priorityScore: 84, waterNeed: 10500, notes: 'High evapotranspiration in west block.' },
  { id: 'FRM-006', farmer: 'Nisha Kulkarni', area: 9.6, soil: 'Sandy loam', stage: 'Maturity', moisture: 39, temperature: 31, lastIrrigation: '2026-11-28', rainfall: 18, urgency: 'Medium', priorityScore: 61, waterNeed: 3800, notes: 'Keep root zone consistently moist.' },
  { id: 'FRM-007', farmer: 'Vikram Joshi', area: 31, soil: 'Alluvial', stage: 'Grand growth', moisture: 23, temperature: 35, lastIrrigation: '2026-11-24', rainfall: 3, urgency: 'Critical', priorityScore: 91, waterNeed: 12400, notes: 'Largest high-risk block in the network.' },
  { id: 'FRM-008', farmer: 'Pooja Gawande', area: 14.3, soil: 'Loamy', stage: 'Tillering', moisture: 48, temperature: 28, lastIrrigation: '2026-11-29', rainfall: 31, urgency: 'Low', priorityScore: 39, waterNeed: 5700, notes: 'No active stress signals.' },
  { id: 'FRM-009', farmer: 'Aditya Bhosale', area: 20.7, soil: 'Red loam', stage: 'Maturity', moisture: 34, temperature: 32, lastIrrigation: '2026-11-26', rainfall: 11, urgency: 'High', priorityScore: 73, waterNeed: 8300, notes: 'Irrigate before afternoon peak.' },
  { id: 'FRM-010', farmer: 'Sonal Wagh', area: 11.4, soil: 'Sandy loam', stage: 'Grand growth', moisture: 41, temperature: 30, lastIrrigation: '2026-11-28', rainfall: 24, urgency: 'Medium', priorityScore: 55, waterNeed: 4600, notes: 'Monitor after next sensor reading.' },
]
