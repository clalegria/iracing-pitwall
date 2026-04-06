import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useLaps } from '../../hooks/useLaps'
import type { Lap } from '../../hooks/useLaps'
import { formatLaptime, formatGapMs } from '../../utils/formatLaptime'
import { gapBackground } from '../../utils/gapStyle'
import styles from './Alltime.module.css'

function ChartTooltip({ active, payload, label }: { active?: boolean, payload?: Array<{ value: number }>, label?: string }) {
  if (!active || !payload?.length) return null
  const gap = payload[0].value
  return (
    <div style={{ backgroundColor: gapBackground(gap, 0.12), border: '1px solid #2e303a', fontSize: 11, padding: '4px 8px' }}>
      <div style={{ color: '#9ca3af', marginBottom: 2 }}>{label}</div>
      <div style={{ color: '#f3f4f6' }}>{gap.toFixed(3)}%</div>
    </div>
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
          <th>Benchmark</th>
          <th>Gap</th>
          <th>Gap %</th>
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

function AllTime() {
  const { laps, loading } = useLaps()

  if (loading) return <p>Loading...</p>

  const chartData = laps.map(lap => ({
    label: `${lap.season} W${lap.week} - ${lap.car} @ ${lap.track}`,
    gap: lap.gap_percent
  }))

  const seasons = groupBySeason(laps)

  return (
    <div className={styles.page}>
      <h1>All-time progress</h1>

      {/* Jump-to links */}
      <nav className={styles.seasonNav}>
        <strong>Jump to season:</strong>
        {seasons.map(([season]) => (
          <a key={season} href={`#season-${season}`}>{season}</a>
        ))}
      </nav>

      {/* All-time chart */}
      <h2>Gap to benchmark over time (%)</h2>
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
            <XAxis dataKey="label" hide />
            <YAxis
              domain={['dataMin - 0.1', 'dataMax + 0.1']}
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

      {/* Per-season sections */}
      {seasons.map(([season, seasonLaps]) => (
        <section key={season} id={`season-${season}`} className={styles.section}>
          <h2 className={styles.sectionHeading}>{season}</h2>
          <SeasonTable laps={seasonLaps} />
        </section>
      ))}
    </div>
  )
}

export default AllTime
