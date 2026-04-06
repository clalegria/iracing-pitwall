// Single source of truth for gap performance tier colours.
// Used by table rows, chart tooltips, and chart dots.

const TIERS: Array<{ threshold: number; r: number; g: number; b: number; alpha: number }> = [
  { threshold: 101,   r: 0,   g: 200, b: 80,  alpha: 0.25 },
  { threshold: 101.5, r: 0,   g: 200, b: 80,  alpha: 0.10 },
  { threshold: 102,   r: 230, g: 210, b: 0,   alpha: 0.20 },
  { threshold: 102.5, r: 255, g: 140, b: 0,   alpha: 0.20 },
  { threshold: 103,   r: 255, g: 90,  b: 0,   alpha: 0.25 },
]
const BAD = { r: 220, g: 50, b: 50, alpha: 0.25 }

// alphaOverride lets callers use a different opacity while keeping the same hue.
// Omit it to use the default alpha for each tier (used by table rows).
export function gapBackground(gap: number, alphaOverride?: number): string {
  for (const { threshold, r, g, b, alpha } of TIERS) {
    if (gap <= threshold) return `rgba(${r}, ${g}, ${b}, ${alphaOverride ?? alpha})`
  }
  return `rgba(${BAD.r}, ${BAD.g}, ${BAD.b}, ${alphaOverride ?? BAD.alpha})`
}
