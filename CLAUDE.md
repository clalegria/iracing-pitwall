# iracing-pitwall — Project Briefing for Claude Code

## What This Project Is

A personal racing intelligence dashboard for iRacing sim racing data. Built by a developer with 17 years of RPGLE/iSeries experience who is new to modern web development — this is a learning project as much as a functional tool. Runs on a home server, accessed via browser from other devices on the local network, and externally via Cloudflare Tunnel.

**Long-term goal:** Make this public so any iRacing member can enter their credentials and view their own stats. All architectural decisions should keep multi-user expansion in mind, even while the app currently serves a single user.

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
| Future | Docker + Cloudflare Tunnel | For permanent deployment and external HTTPS access |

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
- Week is nullable and informational
- `class` on cars is nullable — single-make series cars have no meaningful class grouping
- **Multi-user note:** when user accounts are added, a `users` table and `user_id` scoping will be needed on laps and any future user-specific data

---

## API Endpoints

All endpoints are on Express (port 3000). In development, React calls them via `/api/` prefix which Vite proxies.

| Method | Path | Description |
|---|---|---|
| GET | `/` | Health check |
| GET | `/laps` | All laps with car/track joined. Filters: `season`, `car_class`, `car`, `track` |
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

## Data Sources — Current and Planned

| Data | Source | Status |
|---|---|---|
| Historical lap times (2024S2–2026S2) | Manually compiled CSV, imported once | Done — 79 entries in SQLite |
| Future lap times | Garage 61 API (`/v1/findLaps`) | Planned — personal laps only, no global search |
| Season world record benchmarks | iRacing Data API (`/data/stats/world_records`) | Blocked — iRacing has paused OAuth client ID registration as of March 2026 |
| Season schedule / calendar | iRacing Data API | Blocked for same reason |

**Garage 61 note:** Only returns laps driven by yourself or teammates. Global lap search is not available via API for privacy reasons. Benchmark world records must come from iRacing's API. Garage 61 also only stores data for ~1 year, so historical data beyond that relies on the manually imported CSV.

**iRacing OAuth note:** Legacy authentication was removed December 9, 2025. The new OAuth flow requires a Client ID obtained by registering with iRacing. As of March 23, 2026 iRacing has paused new OAuth client ID registrations. Monitor iRacing forums and release notes for when this reopens. The correct flow for a personal/headless app is **Password Limited Grant**. For the eventual multi-user public version, **Authorization Code Flow** will be needed instead.

**Privacy note:** iRacing has recently restricted driver name visibility behind authentication due to privacy concerns. Do not expose other drivers' names in any part of the app.

---

## Planned Features (deferred)

- **Docker + Cloudflare Tunnel:** containerise for permanent home server deployment with external HTTPS URL
- **Garage 61 API integration:** automatic lap sync after each race (unblocked, implement next)
- **iRacing API integration:** world record benchmarks + season schedule (blocked pending OAuth registration)
- **Season schedule view:** week-by-week grid with track ownership indicators and race times
- **More sections:** Race performance, Purchase history (private), Wishlist (private)
- **Authentication:** required before going multi-user or making private sections work
- **Multi-user / public:** long-term goal — any iRacing member can log in and view their own stats

---

## Conventions and Preferences

- TypeScript strict mode throughout — no `any` unless absolutely necessary and commented
- Milliseconds for all lap time storage; format to `MM:SS.mmm` in display layer
- Season format: `YYYYsQ` e.g. `2025S3` (year + S + quarter number)
- API query params use snake_case: `car_class`, `season`, `track`
- React components in PascalCase, hooks prefixed with `use`
- Explanations required for non-obvious decisions — this is a learning project
