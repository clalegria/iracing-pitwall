import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useLaps } from '../../hooks/useLaps'
import type { Lap } from '../../hooks/useLaps'
import { formatLaptime, formatGapMs } from '../../utils/formatLaptime'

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
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
      <thead>
        <tr style={{ textAlign: 'left', borderBottom: '2px solid #555' }}>
          <th style={{ padding: '6px 10px' }}>Week</th>
          <th style={{ padding: '6px 10px' }}>Car</th>
          <th style={{ padding: '6px 10px' }}>Track</th>
          <th style={{ padding: '6px 10px' }}>Setup</th>
          <th style={{ padding: '6px 10px' }}>My Time</th>
          <th style={{ padding: '6px 10px' }}>Benchmark</th>
          <th style={{ padding: '6px 10px' }}>Gap</th>
          <th style={{ padding: '6px 10px' }}>Gap %</th>
        </tr>
      </thead>
      <tbody>
        {laps.map(lap => (
          <tr key={lap.id} style={{ borderBottom: '1px solid #333' }}>
            <td style={{ padding: '6px 10px' }}>{lap.week ?? '—'}</td>
            <td style={{ padding: '6px 10px' }}>{lap.car}</td>
            <td style={{ padding: '6px 10px' }}>{lap.track}</td>
            <td style={{ padding: '6px 10px' }}>{lap.setup_type ?? '—'}</td>
            <td style={{ padding: '6px 10px', fontVariantNumeric: 'tabular-nums' }}>{formatLaptime(lap.my_laptime_ms)}</td>
            <td style={{ padding: '6px 10px', fontVariantNumeric: 'tabular-nums' }}>{formatLaptime(lap.benchmark_laptime_ms)}</td>
            <td style={{ padding: '6px 10px', fontVariantNumeric: 'tabular-nums' }}>{formatGapMs(lap.my_laptime_ms, lap.benchmark_laptime_ms)}</td>
            <td style={{ padding: '6px 10px', fontVariantNumeric: 'tabular-nums' }}>{lap.gap_percent}%</td>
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
    <div style={{ padding: '2rem' }}>
      <h1>All-time progress</h1>

      {/* Jump-to links */}
      <nav style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 'bold' }}>Jump to season:</span>
        {seasons.map(([season]) => (
          <a key={season} href={`#season-${season}`} style={{ color: '#e74c3c' }}>
            {season}
          </a>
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
        <section key={season} id={`season-${season}`} style={{ marginTop: '3rem' }}>
          <h2 style={{ borderBottom: '1px solid #555', paddingBottom: '0.5rem' }}>{season}</h2>
          <SeasonTable laps={seasonLaps} />
        </section>
      ))}
    </div>
  )
}

export default AllTime
