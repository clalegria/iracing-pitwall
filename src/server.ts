import express from 'express';
import db from './database';

const app = express();
const PORT = 3000;

app.use(express.json());

app.get('/', (req, res) => {
  res.json({ message: 'Pitwall is running' });
});

app.get('/laps', (req, res) => {
  const { season, car_class, car, track } = req.query;

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (season) {
    conditions.push('laps.season = ?');
    params.push(season);
  }
  if (car_class) {
    conditions.push('cars.class = ?');
    params.push(car_class);
  }
  if (car) {
    conditions.push('cars.name = ?');
    params.push(car);
  }
  if (track) {
    conditions.push('tracks.name = ?');
    params.push(track);
  }

  const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

  const laps = db.prepare(`
    SELECT 
      laps.id,
      laps.season,
      laps.week,
      laps.my_laptime_ms,
      laps.benchmark_laptime_ms,
      ROUND(laps.my_laptime_ms * 100.0 / laps.benchmark_laptime_ms, 3) AS gap_percent,
      laps.setup_type,
      cars.name AS car,
      cars.class AS car_class,
      tracks.name AS track
    FROM laps
    JOIN cars ON laps.car_id = cars.id
    JOIN tracks ON laps.track_id = tracks.id
    ${where}
    ORDER BY laps.season, laps.week
  `).all(params);

  res.json(laps);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});