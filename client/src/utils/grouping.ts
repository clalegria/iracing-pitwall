import type { Lap } from "../hooks/useLaps";

// Mean of gap_percent across all laps. Weighted by individual lap count, not by group.
export function avgGap(laps: Lap[]): number {
  return laps.reduce((sum, l) => sum + l.gap_percent, 0) / laps.length;
}

export function groupBySeason(laps: Lap[]): [string, Lap[]][] {
  const map: Record<string, Lap[]> = {};
  for (const lap of laps) {
    if (!map[lap.season]) map[lap.season] = [];
    map[lap.season].push(lap);
  }
  // Sort seasons newest-first. "2026S2" > "2025S3" lexicographically, which works for this format.
  return Object.entries(map)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(
      ([season, laps]) =>
        [season, [...laps].sort((a, b) => (b.week ?? 0) - (a.week ?? 0))] as [string, Lap[]],
    );
}

// Groups laps by a key function, sorts groups by count DESC then avg gap ASC,
// and sorts laps within each group chronologically.
export function groupByField(laps: Lap[], keyFn: (lap: Lap) => string): [string, Lap[]][] {
  const map: Record<string, Lap[]> = {};
  for (const lap of laps) {
    const key = keyFn(lap);
    if (!map[key]) map[key] = [];
    map[key].push(lap);
  }
  return Object.entries(map)
    .sort((a, b) => {
      if (b[1].length !== a[1].length) return b[1].length - a[1].length;
      const avgA = avgGap(a[1]);
      const avgB = avgGap(b[1]);
      return avgA - avgB;
    })
    .map(
      ([key, laps]) =>
        [
          key,
          [...laps].sort(
            (a, b) => a.season.localeCompare(b.season) || (a.week ?? 0) - (b.week ?? 0),
          ),
        ] as [string, Lap[]],
    );
}
