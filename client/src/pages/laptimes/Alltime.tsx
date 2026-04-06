import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useLaps } from '../../hooks/useLaps'
import type { Lap } from '../../hooks/useLaps'
import { formatLaptime, formatGapMs } from '../../utils/formatLaptime'
import styles from './Alltime.module.css'

function gapClass(gapPercent: number): string {
  if (gapPercent <= 101)   return styles.gapExcellent
  if (gapPercent <= 101.5) return styles.gapGood
  if (gapPercent <= 102)   return styles.gapOk
  if (gapPercent <= 102.5) return styles.gapWarning
  if (gapPercent <= 103)   return styles.gapPoor
  return styles.gapBad
}

function groupBySeason(laps: Lap[]): [string, Lap[]][] {
  const map: Record<string, Lap[]> = {}
  for (const lap of laps) {
    if (!map[lap.season]) map[lap.season] = []
    map[lap.season].push(lap)
  }
  // Sort seasons newest-first. "2026S2" > "2025S3" lexicographically, which works for this format.
  return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]))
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
          <tr key={lap.id} className={gapClass(lap.gap_percent)}>
            <td>{lap.week ?? '—'}</td>
            <td>{lap.car_class ?? '—'}</td>
            <td>{lap.car}</td>
            <td>{lap.track}</td>
            <td>{lap.setup_type ?? '—'}</td>
            <td>{formatLaptime(lap.my_laptime_ms)}</td>
            <td>{formatLaptime(lap.benchmark_laptime_ms)}</td>
            <td>{formatGapMs(lap.my_laptime_ms, lap.benchmark_laptime_ms)}</td>
            <td>{lap.gap_percent}%</td>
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
      <ResponsiveContainer width="100%" height={400}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="label" hide />
          <YAxis domain={[100, 106]} tickFormatter={v => `${v}%`} />
          <Tooltip formatter={(value: number) => `${value}%`} />
          <Line type="monotone" dataKey="gap" dot={true} stroke="#e74c3c" />
        </LineChart>
      </ResponsiveContainer>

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
