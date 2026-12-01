import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowDownUp, Binary, Edit3, Eye, Hash, Plus, Search, Trash2, X } from 'lucide-react'
import type { Farm } from '../types'
import { UrgencyBadge } from '../components/Badge'
import { AlgorithmPanel } from '../components/AlgorithmPanel'
import { HashTable } from '../algorithms/HashTable'
import { binarySearchWithTrace } from '../algorithms/Searching'
import { bubbleSort, mergeSort } from '../algorithms/Sorting'
import { calculatePriority, explainPriority } from '../utils/irrigationEngine'

interface Props {
  farms: Farm[]
  setFarms: (farms: Farm[]) => void
}

type SortColumn = 'priorityScore' | 'moisture'
type SortAlgo = 'bubble' | 'merge'

interface LookupFeedback {
  method: 'hash' | 'binary'
  query: string
  found: boolean
  farm?: Farm
  bucket?: number
  probes?: number
  comparisons?: number
  visitedIndices?: number[]
  sortedIdsCount?: number
}

const blank: Farm = {
  id: '',
  farmer: '',
  area: 10,
  soil: 'Loamy',
  stage: 'Tillering',
  moisture: 40,
  temperature: 30,
  lastIrrigation: '2026-11-30',
  rainfall: 20,
  urgency: 'Medium',
  priorityScore: 50,
  waterNeed: 4000,
  notes: '',
}

const idCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

export function Farms({ farms, setFarms }: Props) {
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState<SortColumn>('priorityScore')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const [sortAlgo, setSortAlgo] = useState<SortAlgo>('merge')
  const [lookupId, setLookupId] = useState('FRM-003')
  const [lookupResult, setLookupResult] = useState<LookupFeedback | null>(null)
  const [highlightedId, setHighlightedId] = useState<string | null>(null)
  const [editing, setEditing] = useState<Farm | null>(null)
  const [viewing, setViewing] = useState<Farm | null>(null)
  const [statusMessage, setStatusMessage] = useState('')

  const editTitleId = useId()
  const viewTitleId = useId()
  const lookupInputId = useId()
  const tableCaptionId = useId()
  const editDialogRef = useRef<HTMLDivElement>(null)
  const viewDialogRef = useRef<HTMLDivElement>(null)
  const lastFocusedRef = useRef<HTMLElement | null>(null)

  const hashIndex = useMemo(() => {
    const table = new HashTable<Farm>(31)
    farms.forEach((farm) => table.set(farm.id.trim().toUpperCase(), farm))
    return table
  }, [farms])

  const sortedById = useMemo(
    () => mergeSort(farms, (a, b) => idCollator.compare(a.id, b.id)).result,
    [farms],
  )

  const sortOutput = useMemo(() => {
    const filtered = farms.filter((farm) =>
      `${farm.id} ${farm.farmer}`.toLowerCase().includes(search.toLowerCase()),
    )
    const comparator = (a: Farm, b: Farm) =>
      (a[sortBy] - b[sortBy]) * (sortDirection === 'asc' ? 1 : -1)
    return sortAlgo === 'bubble' ? bubbleSort(filtered, comparator) : mergeSort(filtered, comparator)
  }, [farms, search, sortBy, sortDirection, sortAlgo])

  const visible = sortOutput.result

  const modalMode = editing ? 'edit' : viewing ? 'view' : null

  useEffect(() => {
    const activeDialog =
      modalMode === 'edit' ? editDialogRef.current : modalMode === 'view' ? viewDialogRef.current : null
    if (!activeDialog) return

    lastFocusedRef.current = document.activeElement as HTMLElement | null
    const focusTarget = activeDialog.querySelector<HTMLElement>('input, button')
    focusTarget?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setEditing(null)
        setViewing(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      lastFocusedRef.current?.focus()
    }
  }, [modalMode])

  const toggleSort = (column: SortColumn) => {
    const nextDirection =
      sortBy === column ? (sortDirection === 'desc' ? 'asc' : 'desc') : 'desc'
    setSortBy(column)
    setSortDirection(nextDirection)
    setStatusMessage(
      `Sorted by ${column === 'priorityScore' ? 'Priority' : 'Moisture'}, ${nextDirection}ending, ${visible.length} farms`,
    )
  }

  const runHashLookup = () => {
    const normalized = lookupId.trim().toUpperCase()
    if (!normalized) return
    const stats = hashIndex.getWithStats(normalized)
    setLookupResult({
      method: 'hash',
      query: normalized,
      found: stats.found,
      farm: stats.value,
      bucket: stats.bucket,
      probes: stats.probes,
    })
    setHighlightedId(stats.found && stats.value ? stats.value.id : null)
    setStatusMessage(
      stats.found && stats.value
        ? `Hash table found ${stats.value.id} in bucket ${stats.bucket} with ${stats.probes} probe`
        : `${normalized} not found after ${stats.probes} hash probes`,
    )
  }

  const runBinarySearch = () => {
    const normalized = lookupId.trim().toUpperCase()
    if (!normalized) return
    const targetStub = { ...blank, id: normalized }
    const trace = binarySearchWithTrace(sortedById, targetStub, (a, b) =>
      idCollator.compare(a.id.toUpperCase(), b.id.toUpperCase()),
    )
    const matched = trace.index >= 0 ? sortedById[trace.index] : undefined
    setLookupResult({
      method: 'binary',
      query: normalized,
      found: Boolean(matched),
      farm: matched,
      comparisons: trace.comparisons,
      visitedIndices: trace.visitedIndices,
      sortedIdsCount: sortedById.length,
    })
    setHighlightedId(matched ? matched.id : null)
    setStatusMessage(
      matched
        ? `Binary search found ${matched.id} in ${trace.comparisons} comparisons`
        : `${normalized} not found after ${trace.comparisons} binary search comparisons`,
    )
  }

  const update = (field: keyof Farm, value: string | number) =>
    setEditing((current) =>
      current
        ? ({
            ...current,
            [field]:
              field === 'area' ||
              field === 'moisture' ||
              field === 'temperature' ||
              field === 'rainfall' ||
              field === 'waterNeed'
                ? Number(value)
                : value,
          } as Farm)
        : current,
    )

  const save = () => {
    if (!editing?.farmer || !editing.id) return
    const score = calculatePriority(editing)
    const scored = { ...editing, priorityScore: score.score, urgency: score.urgency }
    setFarms(
      farms.some((farm) => farm.id === scored.id)
        ? farms.map((farm) => (farm.id === scored.id ? scored : farm))
        : [...farms, { ...scored, waterNeed: scored.waterNeed || Math.round(scored.area * 400) }],
    )
    setEditing(null)
  }

  const remove = (id: string) => setFarms(farms.filter((farm) => farm.id !== id))
  const viewingBreakdown = viewing ? explainPriority(viewing) : null

  return (
    <div className="page-body">
      <div role="status" className="visually-hidden">
        {statusMessage}
      </div>

      <div className="page-toolbar">
        <div className="search-box">
          <Search size={17} aria-hidden="true" />
          <input
            aria-label="Filter farms by ID or farmer name"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by farm ID or farmer name..."
          />
        </div>
        <div className="toolbar-actions">
          <div className="segmented" role="group" aria-label="Sorting algorithm">
            <button
              type="button"
              className={sortAlgo === 'merge' ? 'active' : ''}
              onClick={() => setSortAlgo('merge')}
            >
              Merge sort
            </button>
            <button
              type="button"
              className={sortAlgo === 'bubble' ? 'active' : ''}
              onClick={() => setSortAlgo('bubble')}
            >
              Bubble sort
            </button>
          </div>
          <span className="results-count">
            {visible.length} of {farms.length} farms · {sortOutput.comparisons} cmp / {sortOutput.swaps} ops
          </span>
          <button
            type="button"
            className="primary-button"
            onClick={() =>
              setEditing({ ...blank, id: `FRM-${String(farms.length + 1).padStart(3, '0')}` })
            }
          >
            <Plus size={17} aria-hidden="true" /> Add farm
          </button>
        </div>
      </div>

      <section className="panel lookup-panel">
        <div className="lookup-header">
          <div>
            <div className="eyebrow">FAST INDEXING / HASH TABLE &amp; BINARY SEARCH</div>
            <h2>Instant Farm ID Lookup</h2>
          </div>
          <div className="lookup-metrics">
            <span>
              Buckets <b>{hashIndex.capacityCount}</b>
            </span>
            <span>
              Load <b>{hashIndex.loadFactor}</b>
            </span>
            <span>
              Collisions <b>{hashIndex.totalCollisions}</b>
            </span>
          </div>
        </div>

        <div className="lookup-controls">
          <div className="lookup-field">
            <label htmlFor={lookupInputId}>Farm ID</label>
            <input
              id={lookupInputId}
              list="farm-id-options"
              value={lookupId}
              onChange={(event) => setLookupId(event.target.value)}
              placeholder="e.g. FRM-003"
            />
            <datalist id="farm-id-options">
              {sortedById.map((farm) => (
                <option key={farm.id} value={farm.id}>
                  {farm.farmer}
                </option>
              ))}
            </datalist>
          </div>

          <button type="button" className="secondary-button" onClick={runHashLookup}>
            <Hash size={15} aria-hidden="true" /> O(1) Hash Lookup
          </button>
          <button type="button" className="secondary-button" onClick={runBinarySearch}>
            <Binary size={15} aria-hidden="true" /> O(log n) Binary Search
          </button>
          {highlightedId && (
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setHighlightedId(null)
                setLookupResult(null)
              }}
            >
              Clear match
            </button>
          )}
        </div>

        {lookupResult && (
          <div className={`lookup-result ${lookupResult.found ? 'hit' : 'miss'}`}>
            {lookupResult.method === 'hash' ? (
              <span>
                <b>HashTable.get(&quot;{lookupResult.query}&quot;)</b> →{' '}
                {lookupResult.found && lookupResult.farm
                  ? `Found ${lookupResult.farm.farmer} (${lookupResult.farm.urgency}, score ${lookupResult.farm.priorityScore}) in bucket #${lookupResult.bucket} after ${lookupResult.probes} probe(s).`
                  : `Miss at home bucket #${lookupResult.bucket} after ${lookupResult.probes} probe(s).`}
              </span>
            ) : (
              <span>
                <b>binarySearch(&quot;{lookupResult.query}&quot;)</b> →{' '}
                {lookupResult.found && lookupResult.farm
                  ? `Found ${lookupResult.farm.farmer} in ${lookupResult.comparisons} comparisons (midpoints: [${lookupResult.visitedIndices?.join(' → ')}]) across ${lookupResult.sortedIdsCount} sorted records.`
                  : `Not found in ${lookupResult.comparisons} comparisons (midpoints: [${lookupResult.visitedIndices?.join(' → ')}]).`}
              </span>
            )}
            {lookupResult.farm && (
              <button
                type="button"
                className="text-button"
                onClick={() => setViewing(lookupResult.farm!)}
              >
                Inspect record
              </button>
            )}
          </div>
        )}
      </section>

      <section className="panel table-panel">
        <div className="table-intro">
          <div>
            <div className="eyebrow">FIELD REGISTER</div>
            <h2>All registered farms</h2>
            <p>Scores refresh from the simulated rule-based advisory engine.</p>
          </div>
          <span className="engine-tag">
            <span aria-hidden="true" /> SIMULATED RULE-BASED INTELLIGENCE
          </span>
        </div>

        <div className="table-wrap" role="region" aria-labelledby={tableCaptionId} tabIndex={0}>
          <table>
            <caption id={tableCaptionId} className="visually-hidden">
              Registered sugarcane farms sorted by {sortBy === 'priorityScore' ? 'priority' : 'moisture'}
            </caption>
            <thead>
              <tr>
                <th scope="col">Farm</th>
                <th scope="col">Area</th>
                <th scope="col">Soil / growth stage</th>
                <th
                  scope="col"
                  aria-sort={
                    sortBy === 'moisture'
                      ? sortDirection === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                >
                  <button
                    type="button"
                    className="sort-button"
                    aria-description="Sortable"
                    onClick={() => toggleSort('moisture')}
                  >
                    Moisture <ArrowDownUp size={13} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col">Conditions</th>
                <th
                  scope="col"
                  aria-sort={
                    sortBy === 'priorityScore'
                      ? sortDirection === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                >
                  <button
                    type="button"
                    className="sort-button"
                    aria-description="Sortable"
                    onClick={() => toggleSort('priorityScore')}
                  >
                    Priority <ArrowDownUp size={13} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((farm) => (
                <tr key={farm.id} className={highlightedId === farm.id ? 'matched-row' : undefined}>
                  <td>
                    <div className="farm-cell">
                      <div className="farm-avatar" aria-hidden="true">
                        {farm.farmer
                          .split(' ')
                          .map((name) => name[0])
                          .join('')
                          .slice(0, 2)}
                      </div>
                      <div>
                        <b>{farm.id}</b>
                        <span>{farm.farmer}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <b>{farm.area}</b>
                    <span className="cell-muted"> hectares</span>
                  </td>
                  <td>
                    <b>{farm.soil}</b>
                    <span>{farm.stage}</span>
                  </td>
                  <td>
                    <div className="moisture-cell">
                      <div className="mini-progress" aria-hidden="true">
                        <i className={farm.moisture < 28 ? 'danger' : ''} style={{ width: `${farm.moisture}%` }} />
                      </div>
                      <b>{farm.moisture}%</b>
                    </div>
                  </td>
                  <td>
                    <b>{farm.temperature}°C</b>
                    <span>{farm.lastIrrigation}</span>
                  </td>
                  <td>
                    <div className="priority-cell">
                      <UrgencyBadge urgency={farm.urgency} />
                      <b>{farm.priorityScore}</b>
                    </div>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        aria-label={`View details for ${farm.id}`}
                        onClick={() => setViewing(farm)}
                      >
                        <Eye size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${farm.id}`}
                        onClick={() => setEditing(farm)}
                      >
                        <Edit3 size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${farm.id}`}
                        onClick={() => remove(farm.id)}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <AlgorithmPanel
        name="Open-addressed hash table"
        input={`${farms.length} farm IDs (${hashIndex.capacityCount} prime slots)`}
        operation={
          lookupResult?.method === 'hash'
            ? `Bucket #${lookupResult.bucket} · ${lookupResult.probes} probe(s)`
            : `Load factor ${hashIndex.loadFactor} · ${hashIndex.totalCollisions} collisions`
        }
        steps={[
          'Compute polynomial rolling hash h(key) mod capacity',
          'Probe linearly on collision while skipping deleted tombstones',
          'Rehash to next prime capacity when load factor exceeds 0.70',
        ]}
        time="O(1) avg"
        space="O(n)"
        code={
          'index = hash(farmId) % capacity\nwhile keys[index] != empty:\n  if keys[index] == farmId: return values[index]\n  index = (index + 1) % capacity'
        }
      />

      <AlgorithmPanel
        name={`Binary search + ${sortAlgo === 'merge' ? 'Merge sort' : 'Bubble sort'}`}
        input={`${farms.length} farm records`}
        operation={
          lookupResult?.method === 'binary'
            ? `${lookupResult.comparisons} search comparisons`
            : `${sortOutput.comparisons} sort comparisons · ${sortOutput.swaps} ops`
        }
        steps={[
          sortAlgo === 'merge'
            ? 'Recursively split array and merge sorted halves in O(n log n)'
            : 'Sweep adjacent elements and stop early when a pass makes 0 swaps',
          'Sort farm IDs lexicographically with numeric awareness',
          'Halve search window at midpoint until target farm ID matches',
        ]}
        time={sortAlgo === 'merge' ? 'O(n log n) / O(log n)' : 'O(n²) / O(log n)'}
        space={sortAlgo === 'merge' ? 'O(n)' : 'O(1)'}
        code={
          'while low <= high:\n  mid = floor((low + high) / 2)\n  if sorted[mid].id == target: return mid\n  if sorted[mid].id < target: low = mid + 1\n  else: high = mid - 1'
        }
      />

      {editing && (
        <div
          className="modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setEditing(null)
          }}
        >
          <div
            ref={editDialogRef}
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={editTitleId}
          >
            <div className="modal-header">
              <div>
                <div className="eyebrow">
                  {farms.some((farm) => farm.id === editing.id) ? 'EDIT RECORD' : 'NEW RECORD'}
                </div>
                <h2 id={editTitleId}>{editing.id}</h2>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setEditing(null)}
                className="modal-close"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="form-grid">
              <label>
                Farm ID
                <input value={editing.id} onChange={(event) => update('id', event.target.value)} />
              </label>
              <label>
                Farmer name
                <input
                  value={editing.farmer}
                  onChange={(event) => update('farmer', event.target.value)}
                />
              </label>
              <label>
                Area (hectares)
                <input
                  type="number"
                  value={editing.area}
                  onChange={(event) => update('area', event.target.value)}
                />
              </label>
              <label>
                Soil type
                <select value={editing.soil} onChange={(event) => update('soil', event.target.value)}>
                  <option>Black cotton</option>
                  <option>Loamy</option>
                  <option>Alluvial</option>
                  <option>Red loam</option>
                  <option>Sandy loam</option>
                </select>
              </label>
              <label>
                Growth stage
                <select
                  value={editing.stage}
                  onChange={(event) => update('stage', event.target.value)}
                >
                  <option>Tillering</option>
                  <option>Grand growth</option>
                  <option>Maturity</option>
                </select>
              </label>
              <label>
                Moisture %
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={editing.moisture}
                  onChange={(event) => update('moisture', event.target.value)}
                />
              </label>
              <label>
                Temperature °C
                <input
                  type="number"
                  value={editing.temperature}
                  onChange={(event) => update('temperature', event.target.value)}
                />
              </label>
              <label>
                Rainfall forecast mm
                <input
                  type="number"
                  value={editing.rainfall}
                  onChange={(event) => update('rainfall', event.target.value)}
                />
              </label>
              <label>
                Last irrigation
                <input
                  type="date"
                  value={editing.lastIrrigation}
                  onChange={(event) => update('lastIrrigation', event.target.value)}
                />
              </label>
              <label>
                Required water (L)
                <input
                  type="number"
                  value={editing.waterNeed}
                  onChange={(event) => update('waterNeed', event.target.value)}
                />
              </label>
              <label className="full-span">
                Notes
                <textarea
                  value={editing.notes}
                  onChange={(event) => update('notes', event.target.value)}
                />
              </label>
            </div>
            <div className="form-footer">
              <span>Priority recalculates on save.</span>
              <button type="button" className="primary-button" onClick={save}>
                Save farm
              </button>
            </div>
          </div>
        </div>
      )}

      {viewing && viewingBreakdown && (
        <div
          className="modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setViewing(null)
          }}
        >
          <div
            ref={viewDialogRef}
            className="modal detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={viewTitleId}
          >
            <div className="modal-header">
              <div>
                <div className="eyebrow">FIELD DETAIL</div>
                <h2 id={viewTitleId}>
                  {viewing.id} · {viewing.farmer}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setViewing(null)}
                className="modal-close"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="detail-score">
              <div>
                <span>Priority score</span>
                <b>
                  {viewing.priorityScore}
                  <small>/100</small>
                </b>
              </div>
              <UrgencyBadge urgency={viewing.urgency} />
            </div>
            <div className="detail-grid">
              <div>
                <span>Area</span>
                <b>{viewing.area} ha</b>
              </div>
              <div>
                <span>Soil</span>
                <b>{viewing.soil}</b>
              </div>
              <div>
                <span>Growth stage</span>
                <b>{viewing.stage}</b>
              </div>
              <div>
                <span>Moisture</span>
                <b>{viewing.moisture}%</b>
              </div>
              <div>
                <span>Temperature</span>
                <b>{viewing.temperature}°C</b>
              </div>
              <div>
                <span>Last irrigation</span>
                <b>{viewing.lastIrrigation}</b>
              </div>
            </div>
            <div className="why-card">
              <b>Why this priority? ({viewingBreakdown.score} / 100)</b>
              <p>
                {viewing.notes ||
                  'The engine weighs moisture, heat, growth stage, time since irrigation, and rainfall forecast.'}
              </p>
              <div className="breakdown-pills">
                <span>+{viewingBreakdown.moistureRisk} moisture deficit</span>
                <span>+{viewingBreakdown.heatRisk} heat stress</span>
                <span>+{viewingBreakdown.dryDays} dry days ({viewingBreakdown.days}d)</span>
                <span>+{viewingBreakdown.stageWeight} {viewing.stage}</span>
                <span>-{viewingBreakdown.rainBuffer} rainfall buffer</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
