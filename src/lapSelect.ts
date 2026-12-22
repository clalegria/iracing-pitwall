// The one joined lap row: GET /laps, the row POST and PUT return, and the export all use it.
export const LAP_SELECT = `
  SELECT laps.id, laps.car_id, laps.track_id, laps.season, laps.week,
    laps.my_laptime_ms, laps.benchmark_laptime_ms,
    ROUND(laps.my_laptime_ms * 100.0 / laps.benchmark_laptime_ms, 3) AS gap_percent,
    laps.setup_type, cars.name AS car, cars.class AS car_class,
    tracks.name AS track, tracks.country AS track_country
  FROM laps
  JOIN cars ON laps.car_id = cars.id
  JOIN tracks ON laps.track_id = tracks.id
`;

// Chronological; the id breaks ties so the export's order, and its git diff, are stable.
export const LAP_ORDER = "ORDER BY laps.season, laps.week, laps.id";
