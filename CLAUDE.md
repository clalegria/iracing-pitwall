# iracing-pitwall — Project Briefing for Claude Code

## What This Project Is

A personal racing intelligence dashboard for iRacing sim racing data. Built by a 40-year-old software developer from Madeira Island, Portugal, with 17 years of professional RPGLE/iSeries experience but a beginner in modern web development. This is a learning project as much as a functional tool.

The app is hosted on a home server and accessed via browser from phone or other devices. It is currently in active development — functionality first, styling later.

---

## Developer Context

- **Language background:** RPGLE on IBM iSeries (legacy). TypeScript and modern web dev are new.
- **Learning approach:** Wants explanations for every decision, not just copy-paste code. Flag knowledge gaps proactively.
- **Preferred style:** Succinct, direct answers. No unnecessary padding.
- **Stack preference:** TypeScript throughout (frontend and backend).

---

The app runs on the home server. Docker will be used to containerise it for permanent deployment — but Docker setup is deferred until the app is stable enough to "seal".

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

## Project Structure

```
iracing-pitwall/
├── src/                        # Express backend (TypeScript)
│   ├── server.ts               # Main Express app, all API routes
│   ├── database.ts             # SQLite initialisation, schema creation
│   ├── import.ts               # One-time historical data import script
│   └── check.ts                # Throwaway DB verification script (can delete)
├── client/                     # React frontend (Vite)
│   ├── src/
│   │   ├── main.tsx            # React entry point, BrowserRouter wraps App
│   │   ├── App.tsx             # Routes definition, top-level nav
│   │   ├── hooks/
│   │   │   └── useLaps.ts      # Custom hook for fetching lap data
│   │   └── pages/
│   │       └── laptimes/
│   │           └── Laptimes.tsx # Full laptimes dashboard page
│   ├── vite.config.ts          # Vite config with /api proxy to :3000
│   └── package.json
├── data/                       # SQLite DB lives here (gitignored)
│   └── pitwall.db
├── tsconfig.json               # Backend TypeScript config
├── package.json                # Backend dependencies
└── .gitignore                  # Ignores: node_modules/, dist/, data/
```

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

## Car Classes (current data)

| Class | Cars |
|---|---|
| GT3 | Ferrari GT3, BMW GT3, McLaren GT3, Porsche GT3, Acura GT3, Mercedes GT3, Mustang GT3, Aston GT3 |
| GT4 | Mercedes GT4, BMW GT4 |
| GTE | Corvette GTE, Porsche GTE |
| LMP2 | LMP2 |
| LMP3 | LMP3 |
| F4 | F4 |
| Ferrari 296 Challenge | Ferrari 296 Challenge |
| BMW M2 | BMW M2 |
| Porsche Cup | Porsche Cup 992.2 |
| SFL | SFL |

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

**Example filtered request:**
```
GET /laps?car_class=GT3&season=2025S2
```

---

## Data Sources (current and planned)

| Data | Source | Status |
|---|---|---|
| Historical lap times (2024S2–2026S2) | Manually compiled CSV, imported once | Done — 79 entries |
| Future lap times | Garage 61 API (`/v1/findLaps`) | Planned |
| Season world record benchmarks | iRacing Data API (`/data/stats/world_records?car_id=X&track_id=Y&season_year=Y&season_quarter=Q`) | Planned |
| Season schedule / car+track calendar | iRacing Data API | Planned |
| Car and track reference data | iRacing Data API (`get_cars`, `get_tracks`) | Planned |

**Important:** Garage 61's API only returns laps from yourself or teammates — no global lap search. The benchmark times (world records per season) must come from the iRacing Data API, which supports filtering by `season_year` and `season_quarter`. This is intentional — world records from previous seasons are not representative due to physics changes between seasons.

---

## Frontend Structure (current and planned)

### Current routes
- `/laptimes` — main lap times page with collapsible sections: gap-over-time chart, 10 most recent, per-season/class/car/track breakdowns (each collapsed by default, with averages chart + table at the top of each)

### Planned navigation structure

```
/ (root)
├── /season-schedule        # Week-by-week grid of series/tracks, ownership status, race times
├── /laptimes               # Full lap times dashboard (done — collapsible sections)
│   │                       #   ├── Gap to benchmark over time (chart)
│   │                       #   ├── 10 most recent car/track combos
│   │                       #   ├── Per season (done — collapsed by default)
│   │                       #   ├── Per class (done — collapsed by default)
│   │                       #   ├── Per car (done — collapsed by default)
│   │                       #   └── Per track (done — collapsed by default)
├── /race-performance       # Race results, finishing positions (future)
├── /purchase-history       # Content purchased, spend over time (future, private)
└── /wishlist               # Tracks/cars to buy with priority ratings (future, private)
```

**Future public/private split:** season schedule, laptimes, and race performance will be public. Purchase history and wishlist will require authentication. This is a far-future concern — not to be designed for yet.

---

## Key Frontend Patterns

### Custom hook for data fetching
`useLaps(filters?)` in `client/src/hooks/useLaps.ts` — accepts optional filter object, returns `{ laps, loading }`. Use this instead of writing fetch logic directly in components.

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

---

## Development Workflow

### Running in development
Two terminals required:

**Terminal 1 — backend:**
```
npx ts-node src/server.ts
```

**Terminal 2 — frontend (from project root):**
```
cd client && npm run dev
```

Frontend: `http://localhost:5173`
Backend: `http://localhost:3000`

### Running the import script (one-time, already done)
```
npx ts-node src/import.ts
```
Requires `data/laptime-historical-data.csv` to exist.

### Git commits
Commit after each meaningful working change. Format:
```
git add .
git commit -m "short description of what was added/changed"
```

---

## What Has Been Built (session history summary)

1. Project initialised with Node.js + TypeScript + Express
2. SQLite database with cars/tracks/laps schema
3. Historical data imported from manually compiled CSV (79 laps, 2024S2–2026S2)
4. Express API with `/laps` (with filtering), `/cars`, `/tracks`, `/classes`
5. React frontend with Vite, React Router, Recharts
6. `useLaps` custom hook for shared data fetching
7. `/laptimes` page with collapsible sections: gap-over-time chart, 10 most recent combos, per-season/class/car/track breakdowns (all lazy-loaded, collapsed by default, with averages bar chart + table at the top of each; section nav list at the top of the page)

---

## Deferred / Future Work

- **Docker + Cloudflare Tunnel:** containerise the app for permanent home server deployment with external HTTPS access
- **Garage 61 API integration:** automatic lap time sync after each race - this may be dropped and replaced by the iRacing API itself
- **iRacing Data API integration:** world record benchmarks per season, schedule data
- **Season schedule view:** auto-generated week grid with ownership indicators and race times
- **Filtering UI:** dropdowns for season/class/car/track on laptimes pages
- **More chart types:** per-car progress, per-track history
- **Race performance section:** results, positions, iRating changes
- **Purchase history section:** content bought, spend tracking, yearly summaries
- **Wishlist section:** tracks/cars of interest with priority ratings and cost calculator
- **Authentication:** for private sections (purchase history, wishlist)
- **Styling pass:** functionality is being built first; UI polish comes later

---

## Conventions and Preferences

- TypeScript strict mode throughout — no `any` unless absolutely necessary and commented
- Milliseconds for all lap time storage; format to `MM:SS.mmm` in display layer
- Season format: `YYYYsQ` e.g. `2025S3` (year + S + quarter number)
- API query params use snake_case: `car_class`, `season`, `track`
- React components in PascalCase, hooks prefixed with `use`
- Explanations required for non-obvious decisions — this is a learning project