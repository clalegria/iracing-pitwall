---
paths:
  - "src/server.ts"
  - "src/database.ts"
  - "src/import.ts"
  - "src/export.ts"
  - "src/lapSelect.ts"
  - "src/routes/*.ts"
  - "tsconfig.json"
---

# Server

The Express + better-sqlite3 API in `src/`. `database.ts` opens the db and exports the one
shared connection; `routes/{laps,cars,tracks}.ts` are mounted in `server.ts`.

- **Routes are mounted without `/api`**: Vite's proxy strips it (`rewrite` in
  `client/vite.config.ts`). Mount new routers in `server.ts`, before the error handler.
- **The global error handler stays last** and keeps four parameters, or Express won't
  treat it as one. Routes don't wrap their bodies in try/catch except to turn
  `SQLITE_CONSTRAINT_UNIQUE` into a 409; anything else is rethrown to the handler.
- **Every error response is `{ error: string }`**: the Manage pages show `body.error` as
  is (`apiCall`), so the message is user-facing text. Keep that shape for every 4xx/5xx.
- **POST and PUT on laps return the full joined row** (`LAP_SELECT`), the same shape as
  `GET /laps`; the client appends it to state. Cars and tracks return only their own columns.
  A DELETE succeeds with `{ success: true }`.
- **`LAP_SELECT` (`lapSelect.ts`) is the one lap row** for `GET /laps`, POST/PUT and the
  export; a column added there reaches the published site, so it must never name another
  driver. Filter values always go in as `?` parameters, never into the SQL string.
- **Every successful non-GET request re-exports** (middleware in `server.ts`) to
  `client/src/export/pitwall.json`, which is committed: it is the published data and the
  only backup. A write path outside Express must call `exportData()` itself. A failed
  export is logged, not returned: the write already happened.
- **Deleting a car or track used by a lap is a 409**, checked in the handler, not by a
  foreign key (`foreign_keys` is never turned on); the message is the count of laps.
- **A new column is a try/catch `ALTER TABLE ... ADD COLUMN`** under the existing one in
  `database.ts`, plus the column in the `CREATE TABLE` for fresh databases. Never edit
  the `CREATE` alone: it does nothing to an existing file.
- **`DB_PATH` and `PORT` come from `.env`**, loaded by `dotenv` from the working
  directory, so start the server from the repo root. A relative `DB_PATH` resolves
  against the working directory; with none set it falls back to `data/pitwall.db` beside
  `src/`. `.env` is gitignored: never print or commit it.
- **Importing `database.ts` opens the db** (and creates the tables) as a side effect, so
  any script that imports it touches the real file. `import.ts` is a one-off whose
  `data/*.csv` input is gitignored.
- **`GET /cars/classes`** exists but the client doesn't call it (Manage derives classes
  from `/cars`): don't build on it without checking.
- **Root `tsconfig.json` is CommonJS and covers `src/` only** (`rootDir: ./src`): the
  client has its own configs, and a file outside `src/` is not type-checked here.
