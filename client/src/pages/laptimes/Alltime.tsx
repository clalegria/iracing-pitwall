import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useLaps } from '../../hooks/useLaps'

function AllTime() {
  const { laps, loading } = useLaps()

  if (loading) return <p>Loading...</p>

  const chartData = laps.map(lap => ({
    label: `${lap.season} W${lap.week} - ${lap.car} @ ${lap.track}`,
    gap: lap.gap_percent
  }))

  return (
    <div style={{ padding: '2rem' }}>
      <h1>All-time progress</h1>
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
    </div>
  )
}

export default AllTime