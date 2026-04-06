import db from './database';
import fs from 'fs';
import path from 'path';

const carClasses: Record<string, string> = {
  'Mercedes GT4': 'GT4',
  'BMW GT4': 'GT4',
  'F4': 'F4',
  'BMW GT3': 'GT3',
  'Ferrari GT3': 'GT3',
  'McLaren GT3': 'GT3',
  'Porsche GT3': 'GT3',
  'Acura GT3': 'GT3',
  'Mercedes GT3': 'GT3',
  'Mustang GT3': 'GT3',
  'Aston GT3': 'GT3',
  'Corvette GTE': 'GTE',
  'Porsche GTE': 'GTE',
  'LMP2': 'LMP2',
  'LMP3': 'LMP3',
  'Ferrari 296 Challenge': 'Ferrari 296 Challenge',
  'BMW M2': 'BMW M2',
  'Porsche Cup 992.2': 'Porsche Cup',
  'SFL': 'SFL',
};

function laptimeToMs(laptime: string): number {
  const [minutes, rest] = laptime.split(':');
  const [seconds, milliseconds] = rest.split('.');
  return (
    parseInt(minutes) * 60000 +
    parseInt(seconds) * 1000 +
    parseInt(milliseconds)
  );
}

function normaliseTrack(track: string): string {
  if (track === 'Watkins') return 'Watkins Glen';
  return track;
}

const csvPath = path.join(__dirname, '../data/laptime-historical-data.csv');
const raw = fs.readFileSync(csvPath, 'utf-8');
const lines = raw.trim().split('\n').slice(1); // skip header

const insertCar = db.prepare(`
  INSERT OR IGNORE INTO cars (name, class) VALUES (?, ?)
`);
const insertTrack = db.prepare(`
  INSERT OR IGNORE INTO tracks (name) VALUES (?)
`);
const getCarId = db.prepare(`SELECT id FROM cars WHERE name = ?`);
const getTrackId = db.prepare(`SELECT id FROM tracks WHERE name = ?`);
const insertLap = db.prepare(`
  INSERT OR IGNORE INTO laps 
    (car_id, track_id, season, week, my_laptime_ms, benchmark_laptime_ms, setup_type)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const importAll = db.transaction(() => {
  for (const line of lines) {
    const [season, week, car, track, my_laptime, benchmark_laptime, setup_type] =
      line.split(',').map(s => s.trim());

    const normalisedTrack = normaliseTrack(track);
    const carClass = carClasses[car];

    if (!carClass) {
      console.warn(`Unknown car: ${car} — skipping`);
      continue;
    }

    insertCar.run(car, carClass);
    insertTrack.run(normalisedTrack);

    const carRow = getCarId.get(car) as { id: number };
    const trackRow = getTrackId.get(normalisedTrack) as { id: number };

    insertLap.run(
      carRow.id,
      trackRow.id,
      season,
      week ? parseInt(week) : null,
      laptimeToMs(my_laptime),
      laptimeToMs(benchmark_laptime),
      setup_type || null
    );
  }
});

importAll();
console.log('Import complete.');