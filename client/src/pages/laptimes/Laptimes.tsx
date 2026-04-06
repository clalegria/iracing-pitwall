import { useState } from 'react'
import { LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useLaps } from '../../hooks/useLaps'
import type { Lap } from '../../hooks/useLaps'
import { formatLaptime, formatGapMs } from '../../utils/formatLaptime'
import { gapBackground } from '../../utils/gapStyle'
import styles from './Laptimes.module.css'

function ChartTooltip({ active, payload }: { active?: boolean, payload?: Array<{ value: number, payload: { label: string, count?: number } }> }) {
  if (!active || !payload?.length) return null
  const gap = payload[0].value
  const { label, count } = payload[0].payload
  return (
    <div style={{ backgroundColor: gapBackground(gap, 0.85), border: '1px solid #2e303a', fontSize: 13, padding: '4px 8px' }}>
      <div style={{ color: '#000', marginBottom: 2, fontWeight: 700 }}>{label}</div>
      <div style={{ color: '#323232' }}>{gap.toFixed(3)}%</div>
      {count != null && <div style={{ color: '#323232' }}>{count} combos</div>}
    </div>
  )
}

// Lazy collapsible: children are not rendered until the section is first opened.
// Once opened, they stay mounted even when collapsed (avoids chart re-initialisation on re-open).
function Collapsible({ title, defaultOpen = true, nested = false, id, children }: {
  title: React.ReactNode
  defaultOpen?: boolean
  nested?: boolean
  id?: string
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [everOpened, setEverOpened] = useState(defaultOpen)

  function toggle() {
    if (!open) setEverOpened(true)
    setOpen(o => !o)
  }

  return (
    <section id={id} className={nested ? styles.subsection : styles.section}>
      <h2
        className={nested ? styles.subHeading : styles.sectionHeading}
        onClick={toggle}
        style={{ cursor: 'pointer', userSelect: 'none', display: 'flex', alignItems: 'center', gap: 8 }}
      >
        <span className={styles.toggle}>{open ? '▼' : '▶'}</span>
        {title}
      </h2>
      {everOpened && (
        <div style={{ display: open ? undefined : 'none' }}>
          {children}
        </div>
      )}
    </section>
  )
}

function groupBySeason(laps: Lap[]): [string, Lap[]][] {
  const map: Record<string, Lap[]> = {}
  for (const lap of laps) {
    if (!map[lap.season]) map[lap.season] = []
    map[lap.season].push(lap)
  }
  // Sort seasons newest-first. "2026S2" > "2025S3" lexicographically, which works for this format.
  return Object.entries(map)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([season, laps]) => [season, [...laps].sort((a, b) => (b.week ?? 0) - (a.week ?? 0))] as [string, Lap[]])
}

function RecentTable({ laps }: { laps: Lap[] }) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Season</th>
          <th>Week</th>
          <th>Class</th>
          <th>Car</th>
          <th>Track</th>
          <th>Setup</th>
          <th>My Time</th>
          <th>Benchmark Time</th>
          <th>Gap (time)</th>
          <th>Gap (%)</th>
        </tr>
      </thead>
      <tbody>
        {laps.map(lap => (
          <tr key={lap.id} style={{ backgroundColor: gapBackground(lap.gap_percent) }}>
            <td>{lap.season}</td>
            <td>{lap.week ?? '—'}</td>
            <td>{lap.car_class ?? '—'}</td>
            <td>{lap.car}</td>
            <td>{lap.track}</td>
            <td>{lap.setup_type ?? '—'}</td>
            <td>{formatLaptime(lap.my_laptime_ms)}</td>
            <td>{formatLaptime(lap.benchmark_laptime_ms)}</td>
            <td>{formatGapMs(lap.my_laptime_ms, lap.benchmark_laptime_ms)}</td>
            <td>{lap.gap_percent.toFixed(3)}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function SeasonChart({ laps }: { laps: Lap[] }) {
  // Chart wants chronological order (oldest week first)
  const sorted = [...laps].sort((a, b) => (a.week ?? 0) - (b.week ?? 0))
  const data = sorted.map((lap, i) => ({
    index: i,
    label: `W${lap.week ?? '—'} - ${lap.car} @ ${lap.track}`,
    xLabel: lap.week != null ? `W${lap.week}` : '—',
    gap: lap.gap_percent,
  }))
  const n = data.length
  return (
    <div style={{ display: 'flex', height: 180 }}>
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 8px', fontSize: 9, letterSpacing: '0.08em',
        userSelect: 'none', lineHeight: 1.5,
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <span style={{ color: '#f87171', fontWeight: 500 }}>SLOWER</span>
          {Array.from({ length: 6 }, (_, i) => <span key={i} style={{ color: '#f87171' }}>^</span>)}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {Array.from({ length: 6 }, (_, i) => <span key={i} style={{ color: '#4ade80' }}>v</span>)}
          <span style={{ color: '#4ade80', fontWeight: 500 }}>FASTER</span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2e303a" />
          <XAxis
            dataKey="index"
            type="number"
            domain={[0, n - 1]}
            ticks={data.map((_, i) => i)}
            tickFormatter={(idx: number) => data[idx]?.xLabel ?? ''}
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            angle={-30}
            textAnchor="end"
            height={40}
          />
          <YAxis
            domain={[100, 'dataMax + 0.1']}
            tickFormatter={v => `${(v as number).toFixed(1)}%`}
            width={55}
            tick={{ fontSize: 11, fill: '#9ca3af' }}
          />
          <Tooltip content={<ChartTooltip />} />
          <Line
            type="monotone"
            dataKey="gap"
            stroke="#6b7280"
            dot={(props: { cx?: number; cy?: number; index: number; payload: { gap: number } }) => {
              if (props.cx == null || props.cy == null) return <g key={props.index} />
              return <circle key={props.index} cx={props.cx} cy={props.cy} r={4}
                fill={gapBackground(props.payload.gap, 0.85)} stroke="#16171d" strokeWidth={1} />
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

function SeasonTable({ laps }: { laps: Lap[] }) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Week</th>
          <th>Class</th>
          <th>Car</th>
          <th>Track</th>
          <th>Setup</th>
          <th>My Time</th>
          <th>Benchmark Time</th>
          <th>Gap (time)</th>
          <th>Gap (%)</th>
        </tr>
      </thead>
      <tbody>
        {laps.map(lap => (
          <tr key={lap.id} style={{ backgroundColor: gapBackground(lap.gap_percent) }}>
            <td>{lap.week ?? '—'}</td>
            <td>{lap.car_class ?? '—'}</td>
            <td>{lap.car}</td>
            <td>{lap.track}</td>
            <td>{lap.setup_type ?? '—'}</td>
            <td>{formatLaptime(lap.my_laptime_ms)}</td>
            <td>{formatLaptime(lap.benchmark_laptime_ms)}</td>
            <td>{formatGapMs(lap.my_laptime_ms, lap.benchmark_laptime_ms)}</td>
            <td>{lap.gap_percent.toFixed(3)}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function groupByField(laps: Lap[], keyFn: (lap: Lap) => string): [string, Lap[]][] {
  const map: Record<string, Lap[]> = {}
  for (const lap of laps) {
    const key = keyFn(lap)
    if (!map[key]) map[key] = []
    map[key].push(lap)
  }
  return Object.entries(map)
    .sort((a, b) => {
      if (b[1].length !== a[1].length) return b[1].length - a[1].length
      const avgA = a[1].reduce((s, l) => s + l.gap_percent, 0) / a[1].length
      const avgB = b[1].reduce((s, l) => s + l.gap_percent, 0) / b[1].length
      return avgA - avgB
    })
    .map(([key, laps]) => [key, [...laps].sort((a, b) =>
      a.season.localeCompare(b.season) || (a.week ?? 0) - (b.week ?? 0)
    )] as [string, Lap[]])
}

function AveragesBarChart({ groups }: { groups: [string, Lap[]][] }) {
  const data = groups.map(([label, laps]) => ({
    label,
    gap: laps.reduce((sum, l) => sum + l.gap_percent, 0) / laps.length,
    count: laps.length,
  }))
  return (
    <div style={{ display: 'flex', height: 280 }}>
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.75rem',
        padding: '0 8px', fontSize: 9, letterSpacing: '0.08em',
        userSelect: 'none', lineHeight: 1.5,
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <span style={{ color: '#f87171', fontWeight: 500 }}>SLOWER</span>
          {Array.from({ length: 8 }, (_, i) => <span key={i} style={{ color: '#f87171' }}>^</span>)}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {Array.from({ length: 8 }, (_, i) => <span key={i} style={{ color: '#4ade80' }}>v</span>)}
          <span style={{ color: '#4ade80', fontWeight: 500 }}>FASTER</span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 10, bottom: 50, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2e303a" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            angle={-30}
            textAnchor="end"
            interval={0}
          />
          <YAxis
            domain={[100, 'dataMax + 0.1']}
            tickFormatter={v => `${(v as number).toFixed(1)}%`}
            width={55}
            tick={{ fontSize: 11, fill: '#9ca3af' }}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: '#2e303a' }} />
          <Bar dataKey="gap">
            {data.map((entry, i) => (
              <Cell key={i} fill={gapBackground(entry.gap, 0.85)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function AveragesTable({ groups, groupLabel, allLaps }: { groups: [string, Lap[]][], groupLabel: string, allLaps: Lap[] }) {
  const overallAvg = allLaps.reduce((sum, l) => sum + l.gap_percent, 0) / allLaps.length
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>{groupLabel}</th>
          <th>Avg Gap (%)</th>
          <th>Combos</th>
        </tr>
      </thead>
      <tbody>
        {groups.map(([label, laps]) => {
          const avg = laps.reduce((sum, l) => sum + l.gap_percent, 0) / laps.length
          return (
            <tr key={label} style={{ backgroundColor: gapBackground(avg) }}>
              <td>{label}</td>
              <td>{avg.toFixed(3)}%</td>
              <td>{laps.length}</td>
            </tr>
          )
        })}
        <tr style={{ backgroundColor: gapBackground(overallAvg), fontWeight: 600, borderTop: '2px solid #2e303a' }}>
          <td>Overall</td>
          <td>{overallAvg.toFixed(3)}%</td>
          <td>{allLaps.length}</td>
        </tr>
      </tbody>
    </table>
  )
}

function GroupLineChart({ laps }: { laps: Lap[] }) {
  const data = laps.map((lap, i) => ({
    index: i,
    label: `${lap.season} W${lap.week ?? '—'} - ${lap.car} @ ${lap.track}`,
    xLabel: lap.week != null ? `${lap.season} W${lap.week}` : lap.season,
    gap: lap.gap_percent,
  }))
  const n = data.length
  return (
    <div style={{ display: 'flex', height: 180 }}>
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 8px', fontSize: 9, letterSpacing: '0.08em',
        userSelect: 'none', lineHeight: 1.5,
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <span style={{ color: '#f87171', fontWeight: 500 }}>SLOWER</span>
          {Array.from({ length: 6 }, (_, i) => <span key={i} style={{ color: '#f87171' }}>^</span>)}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {Array.from({ length: 6 }, (_, i) => <span key={i} style={{ color: '#4ade80' }}>v</span>)}
          <span style={{ color: '#4ade80', fontWeight: 500 }}>FASTER</span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2e303a" />
          <XAxis
            dataKey="index"
            type="number"
            domain={[0, n - 1]}
            ticks={data.map((_, i) => i)}
            tickFormatter={(idx: number) => data[idx]?.xLabel ?? ''}
            tick={{ fontSize: 9, fill: '#9ca3af' }}
            angle={-30}
            textAnchor="end"
            height={50}
          />
          <YAxis
            domain={[100, 'dataMax + 0.1']}
            tickFormatter={v => `${(v as number).toFixed(1)}%`}
            width={55}
            tick={{ fontSize: 11, fill: '#9ca3af' }}
          />
          <Tooltip content={<ChartTooltip />} />
          <Line
            type="monotone"
            dataKey="gap"
            stroke="#6b7280"
            dot={(props: { cx?: number; cy?: number; index: number; payload: { gap: number } }) => {
              if (props.cx == null || props.cy == null) return <g key={props.index} />
              return <circle key={props.index} cx={props.cx} cy={props.cy} r={4}
                fill={gapBackground(props.payload.gap, 0.85)} stroke="#16171d" strokeWidth={1} />
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

function ClassTable({ laps }: { laps: Lap[] }) {
  const sorted = [...laps].sort((a, b) =>
    b.season.localeCompare(a.season) || (b.week ?? 0) - (a.week ?? 0)
  )
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Season</th>
          <th>Week</th>
          <th>Car</th>
          <th>Track</th>
          <th>Setup</th>
          <th>My Time</th>
          <th>Benchmark Time</th>
          <th>Gap (time)</th>
          <th>Gap (%)</th>
        </tr>
      </thead>
      <tbody>
        {sorted.map(lap => (
          <tr key={lap.id} style={{ backgroundColor: gapBackground(lap.gap_percent) }}>
            <td>{lap.season}</td>
            <td>{lap.week ?? '—'}</td>
            <td>{lap.car}</td>
            <td>{lap.track}</td>
            <td>{lap.setup_type ?? '—'}</td>
            <td>{formatLaptime(lap.my_laptime_ms)}</td>
            <td>{formatLaptime(lap.benchmark_laptime_ms)}</td>
            <td>{formatGapMs(lap.my_laptime_ms, lap.benchmark_laptime_ms)}</td>
            <td>{lap.gap_percent.toFixed(3)}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function CarTable({ laps }: { laps: Lap[] }) {
  const sorted = [...laps].sort((a, b) =>
    b.season.localeCompare(a.season) || (b.week ?? 0) - (a.week ?? 0)
  )
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Season</th>
          <th>Week</th>
          <th>Track</th>
          <th>Setup</th>
          <th>My Time</th>
          <th>Benchmark Time</th>
          <th>Gap (time)</th>
          <th>Gap (%)</th>
        </tr>
      </thead>
      <tbody>
        {sorted.map(lap => (
          <tr key={lap.id} style={{ backgroundColor: gapBackground(lap.gap_percent) }}>
            <td>{lap.season}</td>
            <td>{lap.week ?? '—'}</td>
            <td>{lap.track}</td>
            <td>{lap.setup_type ?? '—'}</td>
            <td>{formatLaptime(lap.my_laptime_ms)}</td>
            <td>{formatLaptime(lap.benchmark_laptime_ms)}</td>
            <td>{formatGapMs(lap.my_laptime_ms, lap.benchmark_laptime_ms)}</td>
            <td>{lap.gap_percent.toFixed(3)}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function TrackTable({ laps }: { laps: Lap[] }) {
  const sorted = [...laps].sort((a, b) =>
    b.season.localeCompare(a.season) || (b.week ?? 0) - (a.week ?? 0)
  )
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Season</th>
          <th>Week</th>
          <th>Class</th>
          <th>Car</th>
          <th>Setup</th>
          <th>My Time</th>
          <th>Benchmark Time</th>
          <th>Gap (time)</th>
          <th>Gap (%)</th>
        </tr>
      </thead>
      <tbody>
        {sorted.map(lap => (
          <tr key={lap.id} style={{ backgroundColor: gapBackground(lap.gap_percent) }}>
            <td>{lap.season}</td>
            <td>{lap.week ?? '—'}</td>
            <td>{lap.car_class ?? '—'}</td>
            <td>{lap.car}</td>
            <td>{lap.setup_type ?? '—'}</td>
            <td>{formatLaptime(lap.my_laptime_ms)}</td>
            <td>{formatLaptime(lap.benchmark_laptime_ms)}</td>
            <td>{formatGapMs(lap.my_laptime_ms, lap.benchmark_laptime_ms)}</td>
            <td>{lap.gap_percent.toFixed(3)}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function SeasonAveragesChart({ seasons }: { seasons: [string, Lap[]][] }) {
  // Chart wants chronological order (oldest season first)
  const data = [...seasons]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map((([season, laps], i) => ({
      index: i,
      label: season,
      xLabel: season,
      gap: laps.reduce((sum, l) => sum + l.gap_percent, 0) / laps.length,
    })))
  const n = data.length
  return (
    <div style={{ display: 'flex', height: 180 }}>
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 8px', fontSize: 9, letterSpacing: '0.08em',
        userSelect: 'none', lineHeight: 1.5,
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <span style={{ color: '#f87171', fontWeight: 500 }}>SLOWER</span>
          {Array.from({ length: 6 }, (_, i) => <span key={i} style={{ color: '#f87171' }}>^</span>)}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {Array.from({ length: 6 }, (_, i) => <span key={i} style={{ color: '#4ade80' }}>v</span>)}
          <span style={{ color: '#4ade80', fontWeight: 500 }}>FASTER</span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2e303a" />
          <XAxis
            dataKey="index"
            type="number"
            domain={[0, n - 1]}
            ticks={data.map((_, i) => i)}
            tickFormatter={(idx: number) => data[idx]?.xLabel ?? ''}
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            angle={-30}
            textAnchor="end"
            height={40}
          />
          <YAxis
            domain={[100, 'dataMax + 0.1']}
            tickFormatter={v => `${(v as number).toFixed(1)}%`}
            width={55}
            tick={{ fontSize: 11, fill: '#9ca3af' }}
          />
          <Tooltip content={<ChartTooltip />} />
          <Line
            type="monotone"
            dataKey="gap"
            stroke="#6b7280"
            dot={(props: { cx?: number; cy?: number; index: number; payload: { gap: number } }) => {
              if (props.cx == null || props.cy == null) return <g key={props.index} />
              return <circle key={props.index} cx={props.cx} cy={props.cy} r={4}
                fill={gapBackground(props.payload.gap, 0.85)} stroke="#16171d" strokeWidth={1} />
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

function SeasonAveragesTable({ seasons, allLaps }: { seasons: [string, Lap[]][], allLaps: Lap[] }) {
  // Overall is the mean of every individual lap — not the mean of season averages.
  // This prevents a season with 1 lap from weighing the same as a season with 10.
  const overallAvg = allLaps.reduce((sum, l) => sum + l.gap_percent, 0) / allLaps.length
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Season</th>
          <th>Avg Gap (%)</th>
          <th>Car/Track Combos</th>
        </tr>
      </thead>
      <tbody>
        {seasons.map(([season, laps]) => {
          const avg = laps.reduce((sum, l) => sum + l.gap_percent, 0) / laps.length
          return (
            <tr key={season} style={{ backgroundColor: gapBackground(avg) }}>
              <td>{season}</td>
              <td>{avg.toFixed(3)}%</td>
              <td>{laps.length}</td>
            </tr>
          )
        })}
        <tr style={{ backgroundColor: gapBackground(overallAvg), fontWeight: 600, borderTop: '2px solid #2e303a' }}>
          <td>Overall</td>
          <td>{overallAvg.toFixed(3)}%</td>
          <td>{allLaps.length}</td>
        </tr>
      </tbody>
    </table>
  )
}

function Laptimes() {
  const { laps, loading } = useLaps()

  if (loading) return <p>Loading...</p>

  const chartData = laps.map((lap, i) => ({
    index: i,
    label: `${lap.season} W${lap.week} - ${lap.car} @ ${lap.track}`,
    xLabel: lap.week != null ? `${lap.season} W${lap.week}` : lap.season,
    gap: lap.gap_percent
  }))

  const n = chartData.length
  const tickIndices = n <= 12
    ? chartData.map((_, i) => i)
    : Array.from({ length: 12 }, (_, i) => Math.round(i * (n - 1) / 11))

  const last10 = [...laps]
    .sort((a, b) => b.season.localeCompare(a.season) || (b.week ?? 0) - (a.week ?? 0))
    .slice(0, 10)

  const seasons = groupBySeason(laps)
  const classes = groupByField(laps, l => l.car_class ?? 'Other')
  const cars = groupByField(laps, l => l.car)
  const tracks = groupByField(laps, l => l.track)

  return (
    <div className={styles.page}>
      <h1>Laptimes</h1>
      <p className={styles.note}>
        This page shows the performance gap between the best laptime in a given car/track combo, compared to the best laptime registered in Garage 61 for the same combo in the same season.
        Fixed setup laptimes, are compared only to fixed setup benchmarks.
      </p>

      <ul className={styles.sectionNav}>
        <li><a href="#all-time">All-time laptimes</a></li>
        <li><a href="#recent">10 most recent car/track combos</a></li>
        <li><a href="#per-season">Per season</a></li>
        <li><a href="#per-class">Per class</a></li>
        <li><a href="#per-car">Per car</a></li>
        <li><a href="#per-track">Per track</a></li>
      </ul>

      <Collapsible title="All-time laptimes" id="all-time">
        <div style={{ display: 'flex', height: 300 }}>
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between',
            padding: '0 8px', fontSize: 9, letterSpacing: '0.08em',
            userSelect: 'none', lineHeight: 1.5,
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ color: '#f87171', fontWeight: 500 }}>SLOWER</span>
              {Array.from({ length: 10 }, (_, i) => <span key={i} style={{ color: '#f87171' }}>^</span>)}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              {Array.from({ length: 10 }, (_, i) => <span key={i} style={{ color: '#4ade80' }}>v</span>)}
              <span style={{ color: '#4ade80', fontWeight: 500 }}>FASTER</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e303a" />
              <XAxis
                dataKey="index"
                type="number"
                domain={[0, n - 1]}
                ticks={tickIndices}
                tickFormatter={(idx: number) => chartData[idx]?.xLabel ?? ''}
                tick={{ fontSize: 10, fill: '#9ca3af' }}
                angle={-30}
                textAnchor="end"
                height={55}
              />
              <YAxis
                domain={[100, 'dataMax + 0.1']}
                tickFormatter={v => `${(v as number).toFixed(1)}%`}
                width={55}
                tick={{ fontSize: 11, fill: '#9ca3af' }}
              />
              <Tooltip content={<ChartTooltip />} />
              <Line
                type="monotone"
                dataKey="gap"
                stroke="#6b7280"
                dot={(props: { cx?: number; cy?: number; index: number; payload: { gap: number } }) => {
                  if (props.cx == null || props.cy == null) return <g key={props.index} />
                  return <circle key={props.index} cx={props.cx} cy={props.cy} r={4}
                    fill={gapBackground(props.payload.gap, 0.85)} stroke="#16171d" strokeWidth={1} />
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Collapsible>

      <Collapsible title="10 most recent car/track combos" id="recent">
        <RecentTable laps={last10} />
      </Collapsible>

      <Collapsible title="Per season" id="per-season" defaultOpen={false}>
        <SeasonAveragesChart seasons={seasons} />
        <div style={{ marginTop: '1rem', marginBottom: '1.5rem' }}>
          <SeasonAveragesTable seasons={seasons} allLaps={laps} />
        </div>
        {seasons.map(([season, seasonLaps]) => (
          <Collapsible key={season} title={season} defaultOpen={false} nested>
            <p className={styles.note}>
              Avg gap: {(seasonLaps.reduce((sum, l) => sum + l.gap_percent, 0) / seasonLaps.length).toFixed(3)}%
            </p>
            <SeasonChart laps={seasonLaps} />
            <div style={{ marginTop: '1rem' }}>
              <SeasonTable laps={seasonLaps} />
            </div>
          </Collapsible>
        ))}
      </Collapsible>

      <Collapsible title="Per class" id="per-class" defaultOpen={false}>
        <AveragesBarChart groups={classes} />
        <div style={{ marginTop: '1rem', marginBottom: '1.5rem' }}>
          <AveragesTable groups={classes} groupLabel="Class" allLaps={laps} />
        </div>
        {classes.map(([cls, classLaps]) => (
          <Collapsible key={cls} title={cls} defaultOpen={false} nested>
            <p className={styles.note}>
              Avg gap: {(classLaps.reduce((sum, l) => sum + l.gap_percent, 0) / classLaps.length).toFixed(3)}%
            </p>
            <GroupLineChart laps={classLaps} />
            <div style={{ marginTop: '1rem' }}>
              <ClassTable laps={classLaps} />
            </div>
          </Collapsible>
        ))}
      </Collapsible>

      <Collapsible title="Per car" id="per-car" defaultOpen={false}>
        <AveragesBarChart groups={cars} />
        <div style={{ marginTop: '1rem', marginBottom: '1.5rem' }}>
          <AveragesTable groups={cars} groupLabel="Car" allLaps={laps} />
        </div>
        {cars.map(([car, carLaps]) => (
          <Collapsible key={car} title={car} defaultOpen={false} nested>
            <p className={styles.note}>
              Avg gap: {(carLaps.reduce((sum, l) => sum + l.gap_percent, 0) / carLaps.length).toFixed(3)}%
            </p>
            <GroupLineChart laps={carLaps} />
            <div style={{ marginTop: '1rem' }}>
              <CarTable laps={carLaps} />
            </div>
          </Collapsible>
        ))}
      </Collapsible>

      <Collapsible title="Per track" id="per-track" defaultOpen={false}>
        <AveragesBarChart groups={tracks} />
        <div style={{ marginTop: '1rem', marginBottom: '1.5rem' }}>
          <AveragesTable groups={tracks} groupLabel="Track" allLaps={laps} />
        </div>
        {tracks.map(([track, trackLaps]) => (
          <Collapsible key={track} title={track} defaultOpen={false} nested>
            <p className={styles.note}>
              Avg gap: {(trackLaps.reduce((sum, l) => sum + l.gap_percent, 0) / trackLaps.length).toFixed(3)}%
            </p>
            <GroupLineChart laps={trackLaps} />
            <div style={{ marginTop: '1rem' }}>
              <TrackTable laps={trackLaps} />
            </div>
          </Collapsible>
        ))}
      </Collapsible>

      <p className={styles.note}>
        Developed by Claudio Alegria, 2026. And by Anthropic's Claude Code. Mostly by Claude Code.
      </p>
    </div>
  )
}

export default Laptimes
