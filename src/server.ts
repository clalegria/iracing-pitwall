import express from 'express';
import db from './database';

const app = express();
const PORT = 3000;

app.use(express.json());

app.get('/', (req, res) => {
  res.json({ message: 'Pitwall is running' });
});

app.get('/laps', (req, res) => {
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
    ORDER BY laps.season, laps.week
  `).all();

  res.json(laps);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});