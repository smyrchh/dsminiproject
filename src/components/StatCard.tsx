import type { ReactNode } from 'react'
interface Props { label: string; value: string | number; detail: string; icon: ReactNode; tone?: 'green' | 'lime' | 'orange' | 'blue' | 'red'; trend?: string }
export function StatCard({ label, value, detail, icon, tone = 'green', trend }: Props) { return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-detail">{trend && <span className="trend">{trend}</span>} {detail}</div></div> }
