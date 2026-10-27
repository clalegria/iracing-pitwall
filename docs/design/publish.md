# The static site and going live

The published app is static files; the database stays on the author's PC. The roadmap holds
the order (*the static site*, then *go live*); this holds the design.

## The two halves

- DECIDED: **the editor is local**. One command starts Express, SQLite and the Vite dev
  server with Manage; it runs only while the author edits laps. Nothing of it is published,
  so there is nothing to lock: no login, no server online, no home server that must stay up.
- DECIDED: **`pnpm export` writes the laps to JSON, committed to git**. Committing it is
  the publish step, and it makes git the database's backup (`data/` is gitignored).
- DECIDED: **the file holds all three tables**, or it is no backup: cars and tracks as
  stored (a car with no laps yet included), laps as `GET /laps` returns them, which carry
  `car_id` and `track_id`. The site reads only the laps, so the `Lap` type doesn't change.
- PROPOSED: **imported at build time** (`import laps from …json`), not fetched: no loading
  state, and the type checker sees the data. A new lap means a rebuild, which a push to
  the host does anyway.
- PROPOSED: **the dev server reads the API, the build reads the JSON**, chosen by
  `import.meta.env.DEV` in the hook, so an edit shows at once while editing.
- PROPOSED: **the server re-exports after every successful write**, so the JSON can't
  fall behind; `pnpm export` stays for a manual run. The author's loop: start the editor,
  edit, commit the JSON, push.
- DECIDED: **Manage is left out of the build**: its routes and nav link sit behind
  `import.meta.env.DEV`, which Vite replaces with `false` and then drops the dead code.
  The Laptimes page's empty-state link and its note about Manage go too. Check by
  searching `dist/` for a Manage-only string.

## Going live

- OPEN: **the registrar and the host**, after the domain is bought. Both projects go on the
  same host, one subdomain each. The host must build on a git push and serve a single-page
  app's deep links (`/laptimes` loaded directly): Cloudflare Pages and Netlify do both with
  a config file; GitHub Pages needs a 404-page workaround. Any registrar works if DNS is
  pointed at the host; Cloudflare's registrar requires its DNS. Turn on WHOIS privacy.
- OPEN: **a landing page on the bare domain** listing the projects: a third small static
  site, and which repo owns it.
- DECIDED: **CI before CD**: a workflow running typecheck, lint and test exists before the
  deploy one.
- Security: no backend, accounts or secrets once static. What remains: if the repo goes
  public, its history too (confirm no `.env`, database or CSV was ever committed); the
  published JSON holds only the author's own times and no one else's name.
- OPEN: whether the repo goes public, and its licence.
- Doing the hosting once here also settles *going live* for `../alt-hist-race-sim`.
