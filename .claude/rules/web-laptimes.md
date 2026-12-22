---
paths:
  - "client/src/pages/laptimes/**"
  - "client/src/components/**"
  - "client/src/hooks/useLaps.ts"
  - "client/src/export/pitwall.json"
  - "client/src/utils/formatLaptime.ts"
  - "client/src/utils/grouping.ts"
  - "client/src/utils/gapStyle.ts"
---

# Laptimes page

The read-only analysis page: gap charts, tables and per-group sections built from one `useLaps()` call.

- **`gapBackground` (`gapStyle.ts`) is the only place tier thresholds and colours exist.** Table rows, bar cells, line dots and the tooltip all call it; `alphaOverride` raises opacity for chart marks. A new tier or hue goes there, never inline.
- **Chart, tooltip and legend colours are literal hex in the TSX**, because Recharts props can't take CSS classes. They mirror tokens in `index.css`; change them together.
- **The Y axis starts at 100**, so a lap faster than its benchmark (gap under 100) is clipped off the charts.
- **Averages are per lap, never of averages**: `avgGap` over a group's laps, and the Overall row over all laps. A one-lap season must not weigh like a ten-lap one.
- **`useLaps` has two sources, picked by `import.meta.env.DEV`**: the dev server fetches the API; the build bundles `client/src/export/pitwall.json` and filters it in memory like the API. A new filter goes in both. The page never writes, in either.
- **The API's fetch re-runs when its query URL changes**, not the filter object, so passing a fresh `{}` each render is safe. Don't "fix" the dependency list to `filters`.
- **`GapLineChart` plots a numeric `index` axis**; tick labels are looked up from `data[idx].xLabel`, so `data` must already be in display order. The all-time chart relies on laps arriving ordered by season then week ascending (`LAP_ORDER`, both sources); the per-group charts sort themselves. `label` is the tooltip text.
- **`LapTable` sorts its rows itself** (season, then week, newest first); caller order is ignored. A new column needs its `ColumnKey` and `COLUMN_DEFS` entry; `mobileHide` columns vanish under 600px. Each section in `Laptimes.tsx` passes a column set that omits the column naming its grouping.
- **`groupBySeason` and `groupByField` order groups differently**: seasons newest first (string compare, which relies on the `YYYYSn` format), other groups by lap count then best average gap.
- **`Collapsible` mounts its children on first open and keeps them mounted** (hidden) afterwards, so charts in closed sections cost nothing and don't re-initialise. The page's `#anchor` nav links target the `id` prop, so the two must match.
- **A track's country is stored as an uppercase ISO alpha-2 code** and lowercased only for the `fi fi-xx` flag class; a null country renders no flag.
