# Open decisions

Questions waiting on the author. Confirm before implementing — do not assume. When one is
settled, **delete it here**: the outcome goes into `docs/ROADMAP.md` if it is work still to
do, or `.claude/rules/` once it is built.

Publishing's and the look's open questions are marked OPEN in their design docs.

## Do race results, purchases and a wishlist survive?

Each would be entered by hand in Manage. Purchases and the wishlist were meant to be
private: on a static site they'd be public, or kept to the local editor.

## Do the CSV and `src/import.ts` stay?

The historical import has run once. Once the exported JSON is committed, the CSV and the
import script may be dead weight, or worth keeping as the record of where the data came from.
