# Roadmap

What is left, in order; the order matters because items create work for each other.
Finished items are deleted. Refer to items by name, not number. Each item's design lives in
the doc it links.

## 1. The look

The sibling project's fonts and palette, keeping this app's layout and its own gap colours.
Starts by porting the screenshots tool and its agent. `docs/design/look.md`.

## 2. Go live

The author's steps: connect the repo in Cloudflare (Worker `iracing-pitwall`, domain
`iracing.clalegria.dev`), make the repo public. Then add its card to `../clalegria.dev`.

## 3. Upgrades

Low priority. TypeScript 7 at the root and in the client (now 6 and 5.9), better-sqlite3 13.
Major versions: read their breaking changes first, one commit each.

## Someday

- **Laptimes filters**: pickers for season, class, car and track; the API already filters.
- **More charts**: per-car progress over time, per-track history.
- **More sections**: race results, purchases, wishlist; whether they survive is in
  `docs/DECISIONS.md`.
