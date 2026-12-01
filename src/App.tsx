import { useEffect, useState } from 'react'
import { Layout } from './components/Layout'
import { Overview } from './pages/Overview'
import { Farms } from './pages/Farms'
import { Scheduler } from './pages/Scheduler'
import { Network } from './pages/Network'
import { initialFarms } from './data/farms'
import type { Farm, Page } from './types'
import { calculatePriority } from './utils/irrigationEngine'
import { createJobs } from './utils/scheduler'
import './styles.css'

const storageKey = 'aquaroute-farms'
function scoreFarm(farm: Farm): Farm { const result = calculatePriority(farm); return { ...farm, priorityScore: result.score, urgency: result.urgency } }
export default function App() {
  const [page, setPage] = useState<Page>('overview'); const [collapsed, setCollapsed] = useState(false); const [farms, setFarms] = useState<Farm[]>(() => { try { const saved = localStorage.getItem(storageKey); return saved ? JSON.parse(saved) : initialFarms } catch { return initialFarms } })
  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(farms)) }, [farms])
  const reset = () => { const resetFarms = initialFarms.map(scoreFarm); setFarms(resetFarms); localStorage.removeItem(storageKey); setPage('overview') }
  const content = page === 'overview' ? <Overview farms={farms} jobs={createJobs(farms)} resources={{ water: 48000, pumps: 3, capacity: 2600, electricity: 8 }} /> : page === 'farms' ? <Farms farms={farms} setFarms={setFarms} /> : page === 'scheduler' ? <Scheduler farms={farms} /> : <Network />
  return <Layout page={page} setPage={setPage} collapsed={collapsed} setCollapsed={setCollapsed} onReset={reset}>{content}</Layout>
}
