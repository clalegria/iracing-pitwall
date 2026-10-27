import { Router } from "express";
import db from "../database";

const router = Router();

const LAP_SELECT = `
  SELECT laps.id, laps.car_id, laps.track_id, laps.season, laps.week,
    laps.my_laptime_ms, laps.benchmark_laptime_ms,
    ROUND(laps.my_laptime_ms * 100.0 / laps.benchmark_laptime_ms, 3) AS gap_percent,
    laps.setup_type, cars.name AS car, cars.class AS car_class,
    tracks.name AS track, tracks.country AS track_country
  FROM laps
  JOIN cars ON laps.car_id = cars.id
  JOIN tracks ON laps.track_id = tracks.id
`;

router.get("/", (req, res) => {
  const { season, car_class, car, track } = req.query;

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (season) {
    conditions.push("laps.season = ?");
    params.push(season);
  }
  if (car_class) {
    conditions.push("cars.class = ?");
    params.push(car_class);
  }
  if (car) {
    conditions.push("cars.name = ?");
    params.push(car);
  }
  if (track) {
    conditions.push("tracks.name = ?");
    params.push(track);
  }

  const where = conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

  const laps = db
    .prepare(`
    SELECT
      laps.id, laps.car_id, laps.track_id, laps.season, laps.week,
      laps.my_laptime_ms, laps.benchmark_laptime_ms,
      ROUND(laps.my_laptime_ms * 100.0 / laps.benchmark_laptime_ms, 3) AS gap_percent,
      laps.setup_type, cars.name AS car, cars.class AS car_class,
      tracks.name AS track, tracks.country AS track_country
    FROM laps
    JOIN cars ON laps.car_id = cars.id
    JOIN tracks ON laps.track_id = tracks.id
    ${where}
    ORDER BY laps.season, laps.week
  `)
    .all(params);

  res.json(laps);
});

router.post("/", (req, res) => {
  const { car_id, track_id, season, week, my_laptime_ms, benchmark_laptime_ms, setup_type } =
    req.body as {
      car_id?: number;
      track_id?: number;
      season?: string;
      week?: number;
      my_laptime_ms?: number;
      benchmark_laptime_ms?: number;
      setup_type?: string;
    };
  if (!car_id || !track_id) {
    res.status(400).json({ error: "Car and track are required" });
    return;
  }
  if (!season || !/^\d{4}S[1-4]$/.test(season.trim())) {
    res.status(400).json({ error: "Invalid season format — use YYYYSx, e.g. 2026S2" });
    return;
  }
  if (typeof my_laptime_ms !== "number" || typeof benchmark_laptime_ms !== "number") {
    res.status(400).json({ error: "Lap times are required" });
    return;
  }
  try {
    const result = db
      .prepare(
        "INSERT INTO laps (car_id, track_id, season, week, my_laptime_ms, benchmark_laptime_ms, setup_type) VALUES (?, ?, ?, ?, ?, ?, ?)",
      )
      .run(
        car_id,
        track_id,
        season.trim(),
        week ?? null,
        my_laptime_ms,
        benchmark_laptime_ms,
        setup_type?.trim() || null,
      );
    const row = db.prepare(`${LAP_SELECT} WHERE laps.id = ?`).get(result.lastInsertRowid);
    res.status(201).json(row);
  } catch (err) {
    if (
      err instanceof Error &&
      (err as NodeJS.ErrnoException).code === "SQLITE_CONSTRAINT_UNIQUE"
    ) {
      res
        .status(409)
        .json({ error: "A lap already exists for this car / track / season combination" });
      return;
    }
    throw err;
  }
});

router.put("/:id", (req, res) => {
  const id = parseInt(req.params.id);
  const { car_id, track_id, season, week, my_laptime_ms, benchmark_laptime_ms, setup_type } =
    req.body as {
      car_id?: number;
      track_id?: number;
      season?: string;
      week?: number;
      my_laptime_ms?: number;
      benchmark_laptime_ms?: number;
      setup_type?: string;
    };
  if (!car_id || !track_id) {
    res.status(400).json({ error: "Car and track are required" });
    return;
  }
  if (!season || !/^\d{4}S[1-4]$/.test(season.trim())) {
    res.status(400).json({ error: "Invalid season format — use YYYYSx, e.g. 2026S2" });
    return;
  }
  if (typeof my_laptime_ms !== "number" || typeof benchmark_laptime_ms !== "number") {
    res.status(400).json({ error: "Lap times are required" });
    return;
  }
  try {
    const result = db
      .prepare(
        "UPDATE laps SET car_id = ?, track_id = ?, season = ?, week = ?, my_laptime_ms = ?, benchmark_laptime_ms = ?, setup_type = ? WHERE id = ?",
      )
      .run(
        car_id,
        track_id,
        season.trim(),
        week ?? null,
        my_laptime_ms,
        benchmark_laptime_ms,
        setup_type?.trim() || null,
        id,
      );
    if (result.changes === 0) {
      res.status(404).json({ error: "Lap not found" });
      return;
    }
    const row = db.prepare(`${LAP_SELECT} WHERE laps.id = ?`).get(id);
    res.json(row);
  } catch (err) {
    if (
      err instanceof Error &&
      (err as NodeJS.ErrnoException).code === "SQLITE_CONSTRAINT_UNIQUE"
    ) {
      res
        .status(409)
        .json({ error: "A lap already exists for this car / track / season combination" });
      return;
    }
    throw err;
  }
});

router.delete("/:id", (req, res) => {
  const id = parseInt(req.params.id);
  const result = db.prepare("DELETE FROM laps WHERE id = ?").run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: "Lap not found" });
    return;
  }
  res.json({ success: true });
});

export default router;
