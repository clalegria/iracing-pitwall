import { describe, expect, it } from "vitest";
import { gapBackground } from "./gapStyle";

const RGBA = /^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/;

function hue(css: string): string {
  const match = RGBA.exec(css);
  if (!match) throw new Error(`not an rgba() colour: ${css}`);
  return match.slice(1, 4).join(",");
}

describe("gapBackground", () => {
  it("returns an rgba() colour for any gap", () => {
    for (const gap of [95, 100, 101, 101.2, 102.7, 103, 110]) {
      expect(gapBackground(gap)).toMatch(RGBA);
    }
  });

  it("includes a tier's threshold in that tier", () => {
    expect(hue(gapBackground(101))).toBe(hue(gapBackground(100)));
    expect(hue(gapBackground(101.01))).not.toBe(hue(gapBackground(101)));
  });

  it("changes hue at each step along the gap scale", () => {
    const hues = [100, 101.2, 101.7, 102.2, 102.7, 104].map((gap) => hue(gapBackground(gap)));
    expect(new Set(hues).size).toBe(hues.length);
  });

  it("keeps the hue and swaps the alpha when overridden", () => {
    for (const gap of [100, 102.2, 104]) {
      const overridden = gapBackground(gap, 0.9);
      expect(hue(overridden)).toBe(hue(gapBackground(gap)));
      expect(overridden).toMatch(/, 0\.9\)$/);
    }
  });
});
