# iracing-pitwall — Project Briefing for Claude Code

## What This Project Is

A personal racing intelligence dashboard for iRacing sim racing data. Built by a developer with 17 years of RPGLE/iSeries experience who is new to modern web development — this is a learning project as much as a functional tool. Runs on a home server, accessed via browser from other devices.

---

## Developer Context

- **Language background:** RPGLE on IBM iSeries (legacy). TypeScript and modern web dev are new.
- **Learning approach:** Wants explanations for every decision, not just copy-paste code. Flag knowledge gaps proactively.
- **Preferred style:** Succinct, direct answers. No unnecessary padding.
- **Stack preference:** TypeScript throughout (frontend and backend).

---

## Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| Backend | Node.js + Express | TypeScript |
| Database | SQLite via `better-sqlite3` | Single file: `data/pitwall.db` |
| Frontend | React 19 + Vite | TypeScript, port 5173 in dev |
| Charts | Recharts | Installed with `--legacy-peer-deps` due to React 19 conflict |
| Routing | React Router DOM | URL-based navigation |
| HTTP | Express on port 3000 | Vite proxies `/api/*` → `localhost:3000` in dev |

---

## Database Schema

```sql
CREATE TABLE cars (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  class TEXT  -- nullable, not all cars belong to a named class
);

CREATE TABLE tracks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE laps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  car_id INTEGER NOT NULL REFERENCES cars(id),
  track_id INTEGER NOT NULL REFERENCES tracks(id),
  season TEXT NOT NULL,           -- e.g. "2025S3"
  week INTEGER,                   -- nullable, informational only
  my_laptime_ms INTEGER NOT NULL, -- lap time in milliseconds
  benchmark_laptime_ms INTEGER NOT NULL, -- season world record in ms
  setup_type TEXT,                -- "Fixed", "Open", or null
  UNIQUE(car_id, track_id, season) -- one entry per car/track/season combo
);
```

**Key design decisions:**
- Lap times stored as milliseconds (integers) — formatting happens in app code
- Season + car + track is the unique key, not season + week + car + track
- Week is nullable and informational — sometimes the same car/track is raced in multiple weeks of the same season
- `class` on cars is nullable — single-make series cars have no meaningful class grouping

---

## API Endpoints

All endpoints are on Express (port 3000). In development, React calls them via `/api/` prefix which Vite proxies.

| Method | Path | Description |
|---|---|---|
| GET | `/` | Health check, returns `{ message: 'Pitwall is running' }` |
| GET | `/laps` | All laps with car/track joined. Supports query filters: `season`, `car_class`, `car`, `track` |
| GET | `/cars` | All cars ordered by class then name |
| GET | `/tracks` | All tracks ordered by name |
| GET | `/classes` | Distinct car classes as a flat string array |

---

## Key Frontend Patterns

### Custom hook for data fetching
`useLaps(filters?)` in `client/src/hooks/useLaps.ts` — accepts optional filter object, returns `{ laps, loading }`.

```typescript
const { laps, loading } = useLaps({ car_class: 'GT3' })
```

### Lap interface
Defined in `useLaps.ts`, import from there:
```typescript
export interface Lap {
  id: number
  season: string
  week: number
  my_laptime_ms: number
  benchmark_laptime_ms: number
  gap_percent: number  // pre-computed by SQL: ROUND(my/benchmark * 100, 3)
  setup_type: string
  car: string
  car_class: string
  track: string
}
```

### Shared components
- `Collapsible` — lazy-mounted collapsible section with toggle. In `client/src/components/`.
- `ChartLegend` — SLOWER/FASTER caret indicator for gap charts. In `client/src/components/`.
- `ChartTooltip` — Recharts tooltip for gap values. In `client/src/components/`.
- `GapLineChart` — unified line chart for gap data. In `client/src/pages/laptimes/components/`.
- `LapTable` — config-driven lap table (pass a `columns` array). In `client/src/pages/laptimes/components/`.

### Shared utilities
- `client/src/utils/formatLaptime.ts` — `formatLaptime(ms)`, `formatGapMs(myMs, benchmarkMs)`
- `client/src/utils/gapStyle.ts` — `gapBackground(gap, alphaOverride?)` — single source for performance tier colours
- `client/src/utils/grouping.ts` — `groupBySeason(laps)`, `groupByField(laps, keyFn)`
- `client/src/utils/calculations.ts` — `avgGap(laps)`

---

## Conventions and Preferences

- TypeScript strict mode throughout — no `any` unless absolutely necessary and commented
- Milliseconds for all lap time storage; format to `MM:SS.mmm` in display layer
- Season format: `YYYYsQ` e.g. `2025S3` (year + S + quarter number)
- API query params use snake_case: `car_class`, `season`, `track`
- React components in PascalCase, hooks prefixed with `use`
- Explanations required for non-obvious decisions — this is a learning project
