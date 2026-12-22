import { describe, expect, it } from "vitest";
import type { Lap } from "../hooks/useLaps";
import { avgGap, groupByField, groupBySeason } from "./grouping";

let nextId = 1;

// A synthetic lap; only the fields under test matter.
function lap(fields: Partial<Lap>): Lap {
  return {
    id: nextId++,
    season: "2026S1",
    week: 1,
    my_laptime_ms: 90_000,
    benchmark_laptime_ms: 88_000,
    gap_percent: 102,
    setup_type: "Open",
    car: "Car A",
    car_class: "GT3",
    track: "Track A",
    track_country: null,
    ...fields,
  };
}

function ids(groups: [string, Lap[]][]): number[] {
  return groups.flatMap(([, laps]) => laps.map((l) => l.id)).sort((a, b) => a - b);
}

describe("avgGap", () => {
  it("is the mean gap_percent", () => {
    const laps = [101, 102, 106].map((gap_percent) => lap({ gap_percent }));
    expect(avgGap(laps)).toBeCloseTo(103);
  });
});

describe("groupBySeason", () => {
  const laps = [
    lap({ season: "2025S4", week: 3 }),
    lap({ season: "2026S2", week: 1 }),
    lap({ season: "2025S4", week: 8 }),
    lap({ season: "2026S1", week: 5 }),
    lap({ season: "2026S2", week: 6 }),
  ];
  const groups = groupBySeason(laps);

  it("keeps every lap exactly once, under its own season", () => {
    expect(ids(groups)).toEqual(laps.map((l) => l.id).sort((a, b) => a - b));
    for (const [season, group] of groups) {
      expect(group.every((l) => l.season === season)).toBe(true);
    }
  });

  it("orders seasons newest first", () => {
    expect(groups.map(([season]) => season)).toEqual(["2026S2", "2026S1", "2025S4"]);
  });

  it("orders laps within a season by week, latest first", () => {
    for (const [, group] of groups) {
      const weeks = group.map((l) => l.week);
      expect(weeks).toEqual([...weeks].sort((a, b) => (b ?? 0) - (a ?? 0)));
    }
  });

  it("does not reorder the input", () => {
    const before = laps.map((l) => l.id);
    groupBySeason(laps);
    expect(laps.map((l) => l.id)).toEqual(before);
  });
});

describe("groupByField", () => {
  const laps = [
    lap({ car: "Few", gap_percent: 100 }),
    lap({ car: "Many", season: "2026S1", week: 4 }),
    lap({ car: "Many", season: "2025S3", week: 9 }),
    lap({ car: "Many", season: "2026S1", week: 2 }),
    lap({ car: "Slow pair", gap_percent: 105 }),
    lap({ car: "Slow pair", gap_percent: 105 }),
    lap({ car: "Fast pair", gap_percent: 101 }),
    lap({ car: "Fast pair", gap_percent: 101 }),
  ];
  const groups = groupByField(laps, (l) => l.car);

  it("keeps every lap exactly once, under its own key", () => {
    expect(ids(groups)).toEqual(laps.map((l) => l.id).sort((a, b) => a - b));
    for (const [car, group] of groups) {
      expect(group.every((l) => l.car === car)).toBe(true);
    }
  });

  it("orders groups by lap count, then by average gap", () => {
    expect(groups.map(([car]) => car)).toEqual(["Many", "Fast pair", "Slow pair", "Few"]);
  });

  it("orders laps within a group oldest first", () => {
    for (const [, group] of groups) {
      const order = group.map((l) => `${l.season}-${String(l.week).padStart(2, "0")}`);
      expect(order).toEqual([...order].sort());
    }
  });
});
