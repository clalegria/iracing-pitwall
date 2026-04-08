import type { ReactNode } from 'react'
import type { Lap } from '../../../hooks/useLaps'
import { formatLaptime, formatGapMs } from '../../../utils/formatLaptime'
import { gapBackground } from '../../../utils/gapStyle'
import styles from './LapTable.module.css'

export type ColumnKey =
  | 'season' | 'week' | 'car_class' | 'car' | 'track' | 'setup_type'
  | 'my_laptime_ms' | 'benchmark_laptime_ms' | 'gap_ms' | 'gap_percent'

const COLUMN_DEFS: Record<ColumnKey, { header: string; cell: (lap: Lap) => ReactNode; mobileHide?: boolean }> = {
  season:               { header: 'Season',         cell: lap => lap.season },
  week:                 { header: 'Week',            cell: lap => lap.week ?? '—',                                          mobileHide: true },
  car_class:            { header: 'Class',           cell: lap => lap.car_class ?? '—',                                     mobileHide: true },
  car:                  { header: 'Car',             cell: lap => lap.car },
  track:                { header: 'Track',           cell: lap => lap.track_country
    ? <><span className={`fi fi-${lap.track_country.toLowerCase()}`} style={{ marginRight: '0.4rem' }} />{lap.track}</>
    : lap.track },
  setup_type:           { header: 'Setup',           cell: lap => lap.setup_type ?? '—',                                    mobileHide: true },
  my_laptime_ms:        { header: 'My Time',         cell: lap => formatLaptime(lap.my_laptime_ms) },
  benchmark_laptime_ms: { header: 'Benchmark Time',  cell: lap => formatLaptime(lap.benchmark_laptime_ms),                  mobileHide: true },
  gap_ms:               { header: 'Gap (time)',      cell: lap => formatGapMs(lap.my_laptime_ms, lap.benchmark_laptime_ms), mobileHide: true },
  gap_percent:          { header: 'Gap (%)',         cell: lap => `${lap.gap_percent.toFixed(3)}%` },
}

// Generic lap table. Pass a columns array to control which columns appear and in what order.
// Rows are always sorted by season DESC, week DESC.
export function LapTable({ laps, columns }: { laps: Lap[], columns: ColumnKey[] }) {
  const sorted = [...laps].sort((a, b) =>
    b.season.localeCompare(a.season) || (b.week ?? 0) - (a.week ?? 0)
  )
  return (
    <div className={styles.tableWrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            {columns.map(col => (
              <th key={col} className={COLUMN_DEFS[col].mobileHide ? styles.mobileHide : undefined}>
                {COLUMN_DEFS[col].header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map(lap => (
            <tr key={lap.id} style={{ backgroundColor: gapBackground(lap.gap_percent) }}>
              {columns.map(col => (
                <td key={col} className={COLUMN_DEFS[col].mobileHide ? styles.mobileHide : undefined}>
                  {COLUMN_DEFS[col].cell(lap)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
