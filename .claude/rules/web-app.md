---
paths:
  - "client/src/App.tsx"
  - "client/src/main.tsx"
  - "client/src/index.css"
  - "client/src/**/*.module.css"
  - "client/index.html"
  - "client/vite.config.ts"
  - "client/package.json"
  - "client/tsconfig.app.json"
---

# Client shell and styling

The routes, the Vite dev setup, the stylesheet split and the compiler settings of `client/`.

- **A new Manage sub-page needs two edits**: a nested `<Route>` in `App.tsx` and a `NavLink` in `Manage.tsx`, which is only a layout around an `<Outlet>`. `/` and `/manage` both redirect (to Laptimes and Manage's laps page).
- **Client code always fetches relative `/api/...`.** Vite's dev proxy strips the `/api` prefix because the Express routes have none, so `/api/laps` reaches `/laps`. Never hard-code `localhost:3000`. The dev server binds `0.0.0.0` on purpose, for other devices on the LAN.
- **Shared styles are global classes in `index.css`**, used as plain-string `className`s next to a page's `styles.x`. Don't make a shared CSS module. A `.module.css` holds only what its own component needs.
- **`App.css` is an unused Vite starter file** (nothing imports it); put styles in `index.css` or a module.
- **The compiler flags that bite**: `verbatimModuleSyntax` (types need `import type`), `erasableSyntaxOnly` (no enums or constructor parameter properties), and `noUnusedLocals` / `noUnusedParameters` (an unused import fails `tsc -b`, hence the build).
