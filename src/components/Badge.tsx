import type { Urgency } from '../types'
export function UrgencyBadge({ urgency }: { urgency: Urgency }) { return <span className={`urgency ${urgency.toLowerCase()}`}><i />{urgency}</span> }
