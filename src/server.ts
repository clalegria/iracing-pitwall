import express from 'express';
import db from './database';
import cors from 'cors';

const app = express();
app.use(cors());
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
      laps.car_id,
      laps.track_id,
      laps.season,
      laps.week,
      laps.my_laptime_ms,
      laps.benchmark_laptime_ms,
      ROUND(laps.my_laptime_ms * 100.0 / laps.benchmark_laptime_ms, 3) AS gap_percent,
      laps.setup_type,
      cars.name AS car,
      cars.class AS car_class,
      tracks.name AS track,
      tracks.country AS track_country
    FROM laps
    JOIN cars ON laps.car_id = cars.id
    JOIN tracks ON laps.track_id = tracks.id
    ${where}
    ORDER BY laps.season, laps.week
  `).all(params);

  res.json(laps);
});

app.get('/cars', (req, res) => {
  const cars = db.prepare(`
    SELECT id, name, class FROM cars ORDER BY class, name
  `).all();
  res.json(cars);
});

app.get('/tracks', (req, res) => {
  const tracks = db.prepare(`
    SELECT id, name, country FROM tracks ORDER BY name
  `).all();
  res.json(tracks);
});

app.get('/classes', (req, res) => {
  const classes = db.prepare(`
    SELECT DISTINCT class FROM cars WHERE class IS NOT NULL ORDER BY class
  `).all();
  res.json(classes.map((row: any) => (row as { class: string }).class));
});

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

app.post('/laps', (req, res) => {
  const { car_id, track_id, season, week, my_laptime_ms, benchmark_laptime_ms, setup_type } =
    req.body as { car_id?: number; track_id?: number; season?: string; week?: number; my_laptime_ms?: number; benchmark_laptime_ms?: number; setup_type?: string };
  if (!car_id || !track_id) { res.status(400).json({ error: 'Car and track are required' }); return }
  if (!season || !/^\d{4}S[1-4]$/.test(season.trim())) { res.status(400).json({ error: 'Invalid season format — use YYYYSx, e.g. 2026S2' }); return }
  if (typeof my_laptime_ms !== 'number' || typeof benchmark_laptime_ms !== 'number') { res.status(400).json({ error: 'Lap times are required' }); return }
  try {
    const result = db.prepare(
      'INSERT INTO laps (car_id, track_id, season, week, my_laptime_ms, benchmark_laptime_ms, setup_type) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(car_id, track_id, season.trim(), week ?? null, my_laptime_ms, benchmark_laptime_ms, setup_type?.trim() || null);
    const row = db.prepare(`${LAP_SELECT} WHERE laps.id = ?`).get(result.lastInsertRowid);
    res.status(201).json(row);
  } catch (err) {
    if (err instanceof Error && (err as NodeJS.ErrnoException).code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(409).json({ error: 'A lap already exists for this car / track / season combination' }); return
    }
    throw err;
  }
});

app.put('/laps/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const { car_id, track_id, season, week, my_laptime_ms, benchmark_laptime_ms, setup_type } =
    req.body as { car_id?: number; track_id?: number; season?: string; week?: number; my_laptime_ms?: number; benchmark_laptime_ms?: number; setup_type?: string };
  if (!car_id || !track_id) { res.status(400).json({ error: 'Car and track are required' }); return }
  if (!season || !/^\d{4}S[1-4]$/.test(season.trim())) { res.status(400).json({ error: 'Invalid season format — use YYYYSx, e.g. 2026S2' }); return }
  if (typeof my_laptime_ms !== 'number' || typeof benchmark_laptime_ms !== 'number') { res.status(400).json({ error: 'Lap times are required' }); return }
  try {
    const result = db.prepare(
      'UPDATE laps SET car_id = ?, track_id = ?, season = ?, week = ?, my_laptime_ms = ?, benchmark_laptime_ms = ?, setup_type = ? WHERE id = ?'
    ).run(car_id, track_id, season.trim(), week ?? null, my_laptime_ms, benchmark_laptime_ms, setup_type?.trim() || null, id);
    if (result.changes === 0) { res.status(404).json({ error: 'Lap not found' }); return }
    const row = db.prepare(`${LAP_SELECT} WHERE laps.id = ?`).get(id);
    res.json(row);
  } catch (err) {
    if (err instanceof Error && (err as NodeJS.ErrnoException).code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(409).json({ error: 'A lap already exists for this car / track / season combination' }); return
    }
    throw err;
  }
});

app.delete('/laps/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const result = db.prepare('DELETE FROM laps WHERE id = ?').run(id);
  if (result.changes === 0) { res.status(404).json({ error: 'Lap not found' }); return }
  res.json({ success: true });
});

app.post('/cars', (req, res) => {
  const { name, class: carClass } = req.body as { name?: string; class?: string }
  if (!name?.trim()) { res.status(400).json({ error: 'Name is required' }); return }
  try {
    const result = db.prepare('INSERT INTO cars (name, class) VALUES (?, ?)').run(name.trim(), carClass?.trim() || null)
    res.status(201).json({ id: result.lastInsertRowid, name: name.trim(), class: carClass?.trim() || null })
  } catch (err) {
    if (err instanceof Error && (err as NodeJS.ErrnoException).code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(409).json({ error: 'A car with that name already exists' }); return
    }
    throw err
  }
})

app.put('/cars/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const { name, class: carClass } = req.body as { name?: string; class?: string }
  if (!name?.trim()) { res.status(400).json({ error: 'Name is required' }); return }
  try {
    const result = db.prepare('UPDATE cars SET name = ?, class = ? WHERE id = ?').run(name.trim(), carClass?.trim() || null, id)
    if (result.changes === 0) { res.status(404).json({ error: 'Car not found' }); return }
    res.json({ id, name: name.trim(), class: carClass?.trim() || null })
  } catch (err) {
    if (err instanceof Error && (err as NodeJS.ErrnoException).code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(409).json({ error: 'A car with that name already exists' }); return
    }
    throw err
  }
})

app.delete('/cars/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM laps WHERE car_id = ?').get(id) as { count: number }
  if (count > 0) { res.status(409).json({ error: `Cannot delete: used by ${count} lap${count === 1 ? '' : 's'}` }); return }
  db.prepare('DELETE FROM cars WHERE id = ?').run(id)
  res.json({ success: true })
})

app.post('/tracks', (req, res) => {
  const { name, country } = req.body as { name?: string; country?: string };
  if (!name?.trim()) {
    res.status(400).json({ error: 'Name is required' });
    return;
  }
  try {
    const result = db.prepare('INSERT INTO tracks (name, country) VALUES (?, ?)').run(name.trim(), country?.trim() || null);
    res.status(201).json({ id: result.lastInsertRowid, name: name.trim(), country: country?.trim() || null });
  } catch (err) {
    if (err instanceof Error && (err as NodeJS.ErrnoException).code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(409).json({ error: 'A track with that name already exists' });
      return;
    }
    throw err;
  }
});

app.put('/tracks/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const { name, country } = req.body as { name?: string; country?: string };
  if (!name?.trim()) {
    res.status(400).json({ error: 'Name is required' });
    return;
  }
  try {
    const result = db.prepare('UPDATE tracks SET name = ?, country = ? WHERE id = ?').run(name.trim(), country?.trim() || null, id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Track not found' });
      return;
    }
    res.json({ id, name: name.trim(), country: country?.trim() || null });
  } catch (err) {
    if (err instanceof Error && (err as NodeJS.ErrnoException).code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(409).json({ error: 'A track with that name already exists' });
      return;
    }
    throw err;
  }
});

app.delete('/tracks/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const { count } = db.prepare(
    'SELECT COUNT(*) AS count FROM laps WHERE track_id = ?'
  ).get(id) as { count: number };
  if (count > 0) {
    res.status(409).json({ error: `Cannot delete: used by ${count} lap${count === 1 ? '' : 's'}` });
    return;
  }
  db.prepare('DELETE FROM tracks WHERE id = ?').run(id);
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});