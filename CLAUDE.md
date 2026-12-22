# CLAUDE.md

**iracing-pitwall**: a personal dashboard of the author's iRacing lap times: per car, track
and season, the gap to that season's benchmark lap, and how it moves over time. A hobby
portfolio piece, largely AI-generated; these rules keep it coherent.

- **The author** has 17 years of RPGLE on IBM i and is new to TypeScript, React and web
  dev; a learning project. When making a design choice, name the web convention behind it
  and why it fits. Answers succinct.
- **One user, no accounts**: the author's own laps. No authentication and no external APIs
  (iRacing, Garage 61): every lap is entered by hand in Manage.
- **Two halves, one codebase**: `pnpm dev` is the local editor (Express + SQLite + Manage),
  run only to edit laps; `pnpm build` is the published static site, Laptimes alone, reading
  `client/src/export/pitwall.json`. The loop: edit in the editor, commit the JSON, push.
- **Live at `iracing.clalegria.dev`**: a Cloudflare Worker of static files
  (`wrangler.jsonc`), built by Cloudflare on every push to `main`: a push publishes.
- **Sibling project**: `../alt-hist-race-sim` shares the doc conventions and, later, the
  fonts and palette. When unsure how something is done there, look.

## Commands
pnpm only (a pnpm workspace: the root is the server, `client/` the web app), from the root:
```
pnpm install      # after a pull or a dependency change
pnpm dev          # the editor: API on :3000 (config from .env) and web app on :5173
pnpm build        # the client: tsc -b, then vite build
pnpm export       # rewrite the JSON export by hand; the editor already does it on each save
pnpm typecheck    # the server, `scripts/`, then the client
pnpm test         # the docs check, then Vitest once; `pnpm --filter client test:watch` on save
pnpm check-docs   # rule files' paths: match real files; docs within their line limits
pnpm lint         # Biome: lint and format check, all but Markdown and the lockfile
pnpm format       # Biome: apply formatting and safe fixes
```
A new dependency goes in with `pnpm add` in its package's folder; one that runs an install
script also needs an `allowBuilds` entry in `pnpm-workspace.yaml`.
**The checks** are `pnpm typecheck`, `pnpm test` and `pnpm lint`. Tests sit beside the code
they test as `*.test.ts`, client only so far. Lint fails only on errors; a `biome-ignore`
carries its reason.

## Invariants
- **`data/pitwall.db` is the only live copy of the data, and it is gitignored**; the
  committed export is its backup, so never hand-edit that or commit it emptied. Never delete,
  recreate or bulk-rewrite it, never drop or rebuild a table, and never run
  `src/import.ts` (a one-off, already run) unless the author asks.
- **Schema changes are additive migrations** in `src/database.ts`, safe to re-run.
- **Lap times are integer milliseconds** in the database and the API; `M:SS.mmm` exists
  only in the display layer and Manage's inputs.
- **One lap per (car, track, season)**: the unique key. Week is nullable and informational.
- **Season is `YYYYSn`**, n the quarter 1–4.
- **The gap is computed once, in SQL** (`gap_percent`); the client never recomputes it.
- **Never show another driver's name**: iRacing hides them for privacy. A benchmark is a
  time, not a person.
- **Nothing published can write**: Manage and the write endpoints are local-only.
- Config and secrets only in the gitignored `.env`.

## Glossary
- **Benchmark**: the season's fastest lap in that car at that track, looked up by hand on
  Garage 61 and entered with the lap; a Fixed-setup lap is compared only with a Fixed one.
- **Gap**: my lap ÷ benchmark × 100; 100 is matching it, higher is slower.
- **Class**: a car's group (GT3, GT4); null for a single-make series.

## Conventions
- TypeScript strict; no `any` without a comment saying why.
- API query params are snake_case (`car_class`, `season`, `track`).
- Conventional commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`), imperative, small.
- Dependencies: take the latest stable version unless a peer conflict forces otherwise; say
  which and why.

## Docs
- `docs/ROADMAP.md` is what to build next; `docs/DECISIONS.md` is what to ask the author
  about, not assume. Read both when picking up a roadmap item.
- `.claude/rules/*.md` hold subsystem rules, loaded by path. How to write any doc:
  `.claude/rules/docs.md`.
- A change that makes a doc wrong fixes it in the same commit.
- Which model does what, and when to use subagents (`.claude/agents/`): @AGENTS.md
