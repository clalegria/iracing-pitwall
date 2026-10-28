import { describe, expect, it } from "vitest";
import { formatGapMs, formatLaptime } from "./formatLaptime";

// The inverse of formatLaptime, for round-trip checks.
function parseLaptime(text: string): number {
  const [minutes, rest] = text.split(":");
  const [seconds, millis] = rest.split(".");
  return (Number(minutes) * 60 + Number(seconds)) * 1000 + Number(millis);
}

describe("formatLaptime", () => {
  it("formats as M:SS.mmm", () => {
    expect(formatLaptime(83456)).toBe("1:23.456");
  });

  it("pads seconds and millis", () => {
    expect(formatLaptime(60_005)).toBe("1:00.005");
    expect(formatLaptime(9_050)).toBe("0:09.050");
  });

  it("parses back to the same milliseconds", () => {
    for (const ms of [0, 1, 999, 1000, 59_999, 60_000, 83_456, 125_001, 600_000]) {
      const text = formatLaptime(ms);
      expect(text).toMatch(/^\d+:\d{2}\.\d{3}$/);
      expect(parseLaptime(text)).toBe(ms);
    }
  });
});

describe("formatGapMs", () => {
  it("signs a slower lap with +", () => {
    expect(formatGapMs(84_690, 83_456)).toBe("+1.234s");
  });

  it("signs a faster lap with -", () => {
    expect(formatGapMs(83_456, 84_690)).toBe("-1.234s");
  });

  it("shows a matched lap as +0.000s", () => {
    expect(formatGapMs(83_456, 83_456)).toBe("+0.000s");
  });

  it("is symmetric apart from the sign", () => {
    for (const diff of [1, 50, 999, 1000, 12_345]) {
      const slower = formatGapMs(90_000 + diff, 90_000);
      const faster = formatGapMs(90_000, 90_000 + diff);
      expect(slower.slice(1)).toBe(faster.slice(1));
      expect(slower[0]).toBe("+");
      expect(faster[0]).toBe("-");
    }
  });
});
