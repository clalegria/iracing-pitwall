# Roadmap

What is left, in order; the order matters because items create work for each other.
Finished items are deleted. Refer to items by name, not number. Each item's design lives in
the doc it links.

## 1. Vitest

Vitest with first tests on the utilities; a root `test` script.

## 2. The docs check

The docs-limit check from `../alt-hist-race-sim/tools/docs`, as a root script.

## 3. The static site

`pnpm export` writes the database to JSON committed to git; the production build reads it
and leaves Manage out. The JSON doubles as the database's backup. `docs/design/publish.md`.

## 4. Small fixes

Laptimes: the intro promises the iRacing API; `W${week}` shows "Wnull"; no error state.
Manage: a car's class can't be cleared. Server: `GET /laps` duplicates `LAP_SELECT`; a lap
time of 0 is accepted. Each is also a gotcha in its rule file: delete both when fixed.

## 5. The look

The sibling project's fonts and palette, keeping this app's layout and its own gap colours.
Starts by porting the screenshots tool and its agent. `docs/design/look.md`.

## 6. Go live

Buy the domain, pick the host, deploy on push behind CI. The author decides when; it can
come before *the look*. `docs/design/publish.md`.

## 7. Upgrades

Low priority. TypeScript 7 at the root and in the client (now 6 and 5.9), better-sqlite3 13.
Major versions: read their breaking changes first, one commit each.

## Someday

- **Laptimes filters**: pickers for season, class, car and track; the API already filters.
- **More charts**: per-car progress over time, per-track history.
- **More sections**: race results, purchases, wishlist; whether they survive is in
  `docs/DECISIONS.md`.
