import Database from 'better-sqlite3';
import path from 'path';

const db = new Database(path.join(__dirname, '../data/pitwall.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS cars (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    class TEXT
  );

  CREATE TABLE IF NOT EXISTS tracks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    country TEXT
  );

  CREATE TABLE IF NOT EXISTS laps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    car_id INTEGER NOT NULL REFERENCES cars(id),
    track_id INTEGER NOT NULL REFERENCES tracks(id),
    season TEXT NOT NULL,
    week INTEGER,
    my_laptime_ms INTEGER NOT NULL,
    benchmark_laptime_ms INTEGER NOT NULL,
    setup_type TEXT,
    UNIQUE(car_id, track_id, season)
  );
`);

// One-time column additions — safe to re-run, errors are swallowed if already applied
try { db.exec('ALTER TABLE tracks ADD COLUMN country TEXT') } catch { /* already exists */ }

export default db;