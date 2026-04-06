# Pitwall — Roadmap

Functionality-first. Items are roughly in priority order within each section.

---

## Data Integration (highest priority)

The app currently relies on a manually compiled CSV import. The goal is live data from iRacing APIs.

### iRacing Data API auth
- POST `https://members-ng.iracing.com/auth` with `{ email, password: md5(password) }`
- Returns a session cookie — store it, reuse for subsequent requests, handle expiry
- Prerequisite for everything else in this section
- Implementation: `src/iracingAuth.ts`

### World record benchmarks sync
- `GET /data/stats/world_records?car_id=X&track_id=Y&season_year=Y&season_quarter=Q`
- Updates `benchmark_laptime_ms` in the `laps` table
- Trigger: `POST /admin/sync/benchmarks`
- Implementation: `src/sync/worldRecords.ts`

### Own lap times sync
- Garage 61 API (`/v1/findLaps`) for own laps — simpler, no iRacing auth needed
- Or iRacing's own lap history endpoint — more complete, requires auth
- Upsert pattern: insert new combos, update existing ones
- Trigger: `POST /admin/sync/laps`
- Implementation: `src/sync/laps.ts`

### Sync trigger UI
- Small "Sync" button in the dashboard
- Shows last-synced timestamp
- Calls the backend sync endpoints above

---

## New Pages

### `/season-schedule`
Week-by-week grid of series/tracks for the current season. Shows ownership status (own the car/track or not) and race times. Requires iRacing schedule data from the Data API.

### `/race-performance`
Race results, finishing positions, iRating changes over time. Public.

### `/purchase-history` *(private)*
Content purchased, spend over time, yearly summaries.

### `/wishlist` *(private)*
Tracks/cars to buy, priority ratings, cost calculator.

---

## Laptimes Page Improvements

- **Filtering UI** — dropdowns for season, class, car, track
- **More chart types** — per-car progress over time, per-track history

---

## Infrastructure

### Docker + Cloudflare Tunnel
- Containerise the app for permanent home server deployment
- Cloudflare Tunnel for external HTTPS access without port-forwarding
- Deferred until the app is stable enough to "seal"

### Authentication
- Required for private sections (purchase history, wishlist)
- Far-future concern — not to be designed for yet

---

## Polish

- **Styling pass** — functionality is being built first; UI polish comes later
- **Error handling** — `useLaps` hook currently has no `.catch()` or error state
