---
paths:
  - "client/src/pages/manage/**"
  - "client/src/hooks/useCars.ts"
  - "client/src/hooks/useTracks.ts"
  - "client/src/utils/api.ts"
  - "client/src/utils/countries.ts"
---

# Manage pages

The local-only editor for laps, cars and tracks: three sub-pages under `/manage`, the
only place a lap or a benchmark is entered.

- **Every write goes through `apiCall`**, never an inline `fetch` with try/catch. It never
  throws: it returns `{ ok, body }`, with network and non-JSON failures turned into
  `body.error`. The reads (`useCars`, `useTracks`, the GET in `ManageLaps`) use plain
  `fetch`; don't copy that into a mutation.
- **The hooks are read-only snapshots with no refetch.** The pages copy their data into
  local state and patch it from each response (POST and PUT return the row, DELETE
  removes it). A mutation that doesn't update local state shows nothing.
- **`PUT` replaces the whole row.** Send every field even for a one-field edit.
- **POST and PUT on laps return the full joined row** (`car`, `track`, `gap_percent`):
  swap it into state rather than patching fields.
- **A refused delete** (409, still used by a lap) lands in `rowErrors`, keyed by id, not
  in the edit error.
- **A car's class box clears on focus** so the datalist offers every class, and blurring
  while empty restores the old class. Only the Clear button removes a class.
- **A lap edit is a panel below the row with an explicit Save**, no blur-save: seven
  fields don't fit inline.
- **The week bound and the `M:SS.mmm` format are checked only in the client**
  (`validateForm`, `parseLaptime` in `ManageLaps`); the server checks the season and that
  lap times are positive integers.
- **`countries.ts` is the one list of country codes**, feeding the track country select.
