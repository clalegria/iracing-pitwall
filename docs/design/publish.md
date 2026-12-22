# Going live

The published app is `pnpm build`'s static files, the lap data bundled in; the database
stays on the author's PC. This holds the design of putting it online.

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
