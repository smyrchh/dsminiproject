import { useEffect, type ReactNode } from 'react'
import {
  Bell,
  ChevronRight,
  Droplets,
  LayoutDashboard,
  Leaf,
  Menu,
  Network,
  PanelLeftClose,
  Settings2,
  Waves,
  Zap,
} from 'lucide-react'
import type { Page } from '../types'

interface Props {
  page: Page
  setPage: (page: Page) => void
  children: ReactNode
  collapsed: boolean
  setCollapsed: (value: boolean) => void
  onReset: () => void
  criticalCount: number
}

const nav: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'farms', label: 'Farms', icon: Leaf },
  { id: 'scheduler', label: 'Pump Scheduler', icon: Zap },
  { id: 'network', label: 'Irrigation Network', icon: Network },
]

const titles: Record<Page, [string, string]> = {
  overview: ['Overview', 'System pulse & water intelligence'],
  farms: ['Farm Management', 'Monitor field health and irrigation priorities'],
  scheduler: ['Smart Pump Scheduler', 'Priority queue and constrained resource allocation'],
  network: ['Irrigation Network', 'Explore the live infrastructure graph'],
}

export function Layout({
  page,
  setPage,
  children,
  collapsed,
  setCollapsed,
  onReset,
  criticalCount,
}: Props) {
  useEffect(() => {
    document.title = `${titles[page][0]} | AquaRoute`
  }, [page])

  const formattedDate = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date())

  return (
    <div className="app-shell">
      <a href="#page-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <aside className={collapsed ? 'sidebar collapsed' : 'sidebar'} aria-label="Workspace sidebar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Droplets size={20} />
          </div>
          <div className="brand-copy">
            <b>
              Aqua<span>Route</span>
            </b>
            <small>SMART IRRIGATION OS</small>
          </div>
        </div>

        <nav className="side-section" aria-label="Primary">
          <div className="side-label">WORKSPACE</div>
          {nav.map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              className={page === id ? 'nav-item active' : 'nav-item'}
              onClick={() => setPage(id)}
              aria-current={page === id ? 'page' : undefined}
              title={collapsed ? label : undefined}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
              {page === id && <ChevronRight className="nav-arrow" size={15} aria-hidden="true" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="system-card">
            <div className="system-icon" aria-hidden="true">
              <Waves size={16} />
            </div>
            <div>
              <b>Network online</b>
              <small>All sensors synced · live</small>
            </div>
          </div>

          <button type="button" className="nav-item" onClick={onReset}>
            <Settings2 size={18} aria-hidden="true" />
            <span>Reset demo data</span>
          </button>

          <button
            type="button"
            className="collapse-button"
            onClick={() => setCollapsed(!collapsed)}
            aria-expanded={!collapsed}
          >
            <PanelLeftClose size={17} aria-hidden="true" />
            <span>{collapsed ? 'Expand sidebar' : 'Collapse sidebar'}</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              type="button"
              className="mobile-menu"
              onClick={() => setCollapsed(!collapsed)}
              aria-label="Toggle navigation menu"
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <span>AquaRoute</span>
            <ChevronRight size={14} aria-hidden="true" />
            <b>{titles[page][0]}</b>
          </div>

          <div className="top-actions">
            <div className="live-pill">
              <i aria-hidden="true" /> LIVE MONITORING
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label={
                criticalCount > 0
                  ? `${criticalCount} critical farm alerts — open Farms`
                  : 'No critical farm alerts'
              }
              onClick={() => setPage('farms')}
            >
              <Bell size={18} aria-hidden="true" />
              {criticalCount > 0 && <i aria-hidden="true" />}
            </button>
            <div className="avatar" aria-label="User profile AJ">
              AJ
            </div>
          </div>
        </header>

        <div className="page-heading">
          <div>
            <div className="eyebrow">CONTROL CENTER / {page.toUpperCase()}</div>
            <h1 id="page-content" tabIndex={-1}>
              {titles[page][0]}
            </h1>
            <p>{titles[page][1]}</p>
          </div>
          <div className="date-chip">
            <span className="sun" aria-hidden="true">
              ☼
            </span>
            {formattedDate} <span className="timezone">IST</span>
          </div>
        </div>

        {children}
      </main>
    </div>
  )
}
