# iracing-pitwall

A dashboard of my iRacing lap times: per car, track and season, how far each lap is from
that season's benchmark, and how the gap moves over time.

Live at https://iracing.clalegria.dev/

## How it works
- **A local editor** (`pnpm dev`): an Express + SQLite API and the Manage pages, where I
  enter each lap by hand. It runs only on my PC.
- **A static site** (`pnpm build`): the Laptimes page alone, with the laps bundled in from
  `client/src/export/pitwall.json`, which the editor rewrites on every save. No server, no
  database, no accounts.

Built with TypeScript, React, Vite, Recharts, Express and SQLite, largely by Claude Code.
`CLAUDE.md` has the conventions, `docs/ROADMAP.md` what is left to build.

## License
All rights reserved, see `LICENSE`. The code and data are public to read, not to reuse.

An unofficial fan project, not affiliated with iRacing or Garage 61.
