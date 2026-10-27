# The look: the sibling's fonts and palette

Not a makeover. Take `../alt-hist-race-sim`'s faces and colours so the two portfolio sites
read as one family; keep this app's layout, components, collapsibles, flags and gap colours.
Its look is described in `../alt-hist-race-sim/docs/style/timing-tower.md`, with a mockup.

## Scope

- DECIDED: **fonts and palette only**. No Tailwind, Radix or shadcn components: this app
  keeps plain CSS, global classes in `index.css` and CSS modules beside each page.
- DECIDED: **the gap tier colours stay this app's own** (`gapStyle.ts`): they name a fact,
  how close a lap is to the benchmark, and are its most distinctive element.
- OPEN: **the head band and striped rows** (a table's header darker than its body,
  alternating row fills). Cheap once the tokens exist and most of what makes the sibling
  look like itself, but beyond fonts and palette.
- OPEN: **a light theme**. The sibling defaults to dark with a light toggle and a blocking
  script against a flash; this app is dark only. Light means every token twice.

## Steps

1. **Screenshots first**: port `tools/screenshots` and the `screenshot-checker` agent, so
   every later step is checked in pictures, before and after.
2. **Fonts**: self-host Archivo (variable, `standard.css`, for its width axis) and IBM Plex
   Mono through `@fontsource`, imported in `main.tsx`; drop the Google Fonts link for DM
   Mono in `index.html`. Archivo for text, Plex Mono with tabular figures for every lap
   time and gap. PROPOSED: also the sibling's display capitals for page and section titles,
   and mono labels for table heads; that is what makes the faces read as the same family.
3. **Tokens**: replace the starter's `:root` variables with the sibling's oklch values,
   under the sibling's names (`--color-background`, `--color-card`, `--color-border`, …)
   as plain CSS variables, renamed across the CSS modules in one pass. Delete the unused
   ones.
4. **Hard-coded colours**: the hex values in TSX (chart grids and ticks,
   `ChartTooltip`, `ChartLegend`, total rows' borders) move to tokens, read in Recharts
   props through `var(--…)`. The legend's red and green become the palette's loss and gain.
5. **Gap tiers on the new surfaces**: they are alpha tints, and alpha composites lower
   than it looks. Measure text contrast on each tier over the new card and row colours
   (4.5:1 minimum) and adjust alpha, not hue.
6. **The accent**: OPEN what teal means here. In the sibling it means "won the thing on
   screen"; here, perhaps a lap under the benchmark, or only the active nav and controls.

Each step is its own commit and its own screenshots; stop after any step and the app is
still whole.
