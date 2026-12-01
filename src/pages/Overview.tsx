import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Droplets,
  Gauge,
  Leaf,
  MoreHorizontal,
  Timer,
  Waves,
  Zap,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Farm, IrrigationJob, Page, ResourceConfig } from '../types'
import { StatCard } from '../components/StatCard'
import { UrgencyBadge } from '../components/Badge'

const moistureData = [
  { day: '24 Nov', moisture: 36, threshold: 42 },
  { day: '25 Nov', moisture: 34, threshold: 42 },
  { day: '26 Nov', moisture: 38, threshold: 42 },
  { day: '27 Nov', moisture: 35, threshold: 42 },
  { day: '28 Nov', moisture: 41, threshold: 42 },
  { day: '29 Nov', moisture: 39, threshold: 42 },
  { day: '30 Nov', moisture: 37, threshold: 42 },
  { day: '01 Dec', moisture: 39, threshold: 42 },
]

interface Props {
  farms: Farm[]
  jobs: IrrigationJob[]
  resources: ResourceConfig
  onNavigate: (page: Page) => void
}

export function Overview({ farms, jobs, resources, onNavigate }: Props) {
  const critical = farms.filter((farm) => farm.urgency === 'Critical')
  const pending = jobs.filter((job) => job.status === 'queued').length
  const totalArea = farms.reduce((sum, farm) => sum + farm.area, 0)
  const avgMoisture = farms.length
    ? Math.round(farms.reduce((sum, farm) => sum + farm.moisture, 0) / farms.length)
    : 0
  const highestRisk = [...farms].sort((a, b) => b.priorityScore - a.priorityScore)[0]
  const distribution = [
    { name: 'Critical', count: critical.length, color: '#e46c54' },
    {
      name: 'High',
      count: farms.filter((farm) => farm.urgency === 'High').length,
      color: '#e5a53f',
    },
    {
      name: 'Medium',
      count: farms.filter((farm) => farm.urgency === 'Medium').length,
      color: '#a8c96e',
    },
    {
      name: 'Low',
      count: farms.filter((farm) => farm.urgency === 'Low').length,
      color: '#4f9f79',
    },
  ]

  return (
    <div className="page-body">
      <div className="stat-grid">
        <StatCard
          label="Registered farms"
          value={farms.length}
          detail={`Across ${totalArea.toFixed(1)} hectares`}
          icon={<Leaf size={18} aria-hidden="true" />}
          tone="green"
          trend="↑ live"
        />
        <StatCard
          label="Pending requests"
          value={pending}
          detail="Priority queue depth"
          icon={<Timer size={18} aria-hidden="true" />}
          tone="orange"
        />
        <StatCard
          label="Available pumps"
          value={`${resources.pumps} / 4`}
          detail="Pumps operational"
          icon={<Zap size={18} aria-hidden="true" />}
          tone="lime"
        />
        <StatCard
          label="Available water"
          value={`${(resources.water / 1000).toFixed(1)}k L`}
          detail="Reservoir capacity"
          icon={<Droplets size={18} aria-hidden="true" />}
          tone="blue"
        />
        <StatCard
          label="Urgent irrigation"
          value={critical.length}
          detail="Require action today"
          icon={<AlertTriangle size={18} aria-hidden="true" />}
          tone="red"
        />
      </div>

      <div className="dashboard-grid top-grid">
        <section className="panel chart-panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">FIELD TELEMETRY</div>
              <h2>Soil moisture overview</h2>
            </div>
            <div className="chart-legend">
              <span>
                <i className="legend-dot mint" aria-hidden="true" /> Actual moisture
              </span>
              <span>
                <i className="legend-dot dashed" aria-hidden="true" /> Target threshold
              </span>
              <button
                type="button"
                className="more"
                aria-label="View farm moisture details"
                onClick={() => onNavigate('farms')}
              >
                <MoreHorizontal size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="chart-subline">
            <b>{avgMoisture}%</b>
            <span>
              average moisture <em>{avgMoisture < 42 ? '↓ below 42% target' : '↑ within target'}</em>
            </span>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={moistureData} margin={{ top: 10, right: 12, left: -22, bottom: 0 }}>
              <defs>
                <linearGradient id="moistureFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#73b894" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#73b894" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#e9eee9" />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#89938e', fontSize: 11 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#89938e', fontSize: 11 }}
                domain={[20, 55]}
                tickFormatter={(value) => `${value}%`}
              />
              <Tooltip
                contentStyle={{
                  border: '1px solid #dce6df',
                  borderRadius: 10,
                  boxShadow: '0 4px 14px #163b2314',
                }}
              />
              <Area
                type="monotone"
                dataKey="threshold"
                stroke="#b6c7bc"
                strokeDasharray="5 5"
                fill="none"
                strokeWidth={1.5}
              />
              <Area
                type="monotone"
                dataKey="moisture"
                stroke="#4a9b74"
                fill="url(#moistureFill)"
                strokeWidth={2.5}
              />
            </AreaChart>
          </ResponsiveContainer>
        </section>

        <section className="panel distribution-panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">PRIORITY MODEL</div>
              <h2>Request distribution</h2>
            </div>
            <button
              type="button"
              className="more"
              aria-label="Open Pump Scheduler"
              onClick={() => onNavigate('scheduler')}
            >
              <MoreHorizontal size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="distribution-chart">
            <ResponsiveContainer width="100%" height={170}>
              <BarChart data={distribution} layout="vertical" margin={{ left: 10, right: 24, top: 0, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#67736c', fontSize: 12 }}
                  width={60}
                />
                <Bar
                  dataKey="count"
                  radius={[0, 5, 5, 0]}
                  barSize={15}
                  label={{ position: 'right', fill: '#263c30', fontSize: 12, fontWeight: 700 }}
                >
                  {distribution.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="distribution-foot">
            <b>{farms.length}</b>
            <span>total active requests</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </div>
        </section>
      </div>

      <div className="dashboard-grid bottom-grid">
        <section className="panel activity-panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">OPERATIONS LOG</div>
              <h2>Recent scheduling activity</h2>
            </div>
            <button type="button" className="text-button" onClick={() => onNavigate('scheduler')}>
              View all <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="activity-list">
            <div className="activity-row">
              <div className="activity-icon completed" aria-hidden="true">
                <CheckCircle2 size={16} />
              </div>
              <div>
                <b>Hash index synchronized</b>
                <span>{farms.length} farm keys mapped for O(1) lookup</span>
              </div>
              <time>live</time>
            </div>
            <div className="activity-row">
              <div className="activity-icon scheduled" aria-hidden="true">
                <Clock3 size={16} />
              </div>
              <div>
                <b>Priority queue indexed</b>
                <span>{pending} requests ranked by max-heap</span>
              </div>
              <time>ready</time>
            </div>
            {highestRisk && (
              <div className="activity-row">
                <div className="activity-icon alert" aria-hidden="true">
                  <AlertTriangle size={16} />
                </div>
                <div>
                  <b>
                    {highestRisk.id} top priority ({highestRisk.priorityScore})
                  </b>
                  <span>
                    {highestRisk.moisture}% moisture · {highestRisk.temperature}°C
                  </span>
                </div>
                <time>{highestRisk.urgency}</time>
              </div>
            )}
            <div className="activity-row">
              <div className="activity-icon queued" aria-hidden="true">
                <Waves size={16} />
              </div>
              <div>
                <b>Circular buffer configured</b>
                <span>
                  {resources.pumps * 2} pump slots · {resources.capacity.toLocaleString()} L/hr
                </span>
              </div>
              <time>standby</time>
            </div>
          </div>
        </section>

        <section className="panel alert-panel">
          <div className="panel-header">
            <div>
              <div className="eyebrow">ATTENTION REQUIRED</div>
              <h2>Critical farm alerts</h2>
            </div>
            <span className="alert-count">{critical.length} active</span>
          </div>

          {critical.length === 0 ? (
            <div className="alert-card">
              <div className="activity-icon completed" aria-hidden="true">
                <CheckCircle2 size={16} />
              </div>
              <div>
                <b>No critical alerts</b>
                <span>All fields currently above critical threshold</span>
              </div>
            </div>
          ) : (
            critical.map((farm) => (
              <div className="alert-card" key={farm.id}>
                <div className="alert-symbol" aria-hidden="true">
                  <AlertTriangle size={16} />
                </div>
                <div>
                  <b>
                    {farm.id} · {farm.farmer}
                  </b>
                  <span>
                    {farm.moisture}% moisture · {farm.temperature}°C
                  </span>
                </div>
                <UrgencyBadge urgency={farm.urgency} />
              </div>
            ))
          )}

          <div className="resource-summary">
            <div className="eyebrow">RESOURCE AVAILABILITY</div>
            <div className="resource-line">
              <span>
                <Gauge size={15} aria-hidden="true" /> Pump allocation capacity
              </span>
              <b>{Math.round((resources.pumps / 4) * 100)}%</b>
            </div>
            <div className="progress">
              <i style={{ width: `${Math.max(10, (resources.pumps / 4) * 100)}%` }} />
            </div>
            <div className="resource-line">
              <span>
                <Droplets size={15} aria-hidden="true" /> Reservoir available
              </span>
              <b>{Math.round((resources.water / 50000) * 100)}%</b>
            </div>
            <div className="progress water">
              <i style={{ width: `${Math.min(100, Math.max(10, (resources.water / 50000) * 100))}%` }} />
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
