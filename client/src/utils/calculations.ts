import type { Lap } from '../hooks/useLaps'

// Mean of gap_percent across all laps. Weighted by individual lap count, not by group.
export function avgGap(laps: Lap[]): number {
  return laps.reduce((sum, l) => sum + l.gap_percent, 0) / laps.length
}
