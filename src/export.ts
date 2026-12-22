import { writeFileSync } from "node:fs";
import path from "node:path";
import db from "./database";
import { LAP_ORDER, LAP_SELECT } from "./lapSelect";

// Committed to git: the published site's data and the database's backup.
export const EXPORT_PATH = path.join(__dirname, "../client/src/export/pitwall.json");

// Reads the database (never writes it) and rewrites the export file.
export function exportData(): void {
  const data = {
    cars: db.prepare("SELECT id, name, class FROM cars ORDER BY id").all(),
    tracks: db.prepare("SELECT id, name, country FROM tracks ORDER BY id").all(),
    laps: db.prepare(`${LAP_SELECT} ${LAP_ORDER}`).all(),
  };
  writeFileSync(EXPORT_PATH, `${JSON.stringify(data, null, 2)}\n`);
}

// `pnpm export` runs this file directly; the server imports it to re-export after a write.
if (require.main === module) {
  exportData();
  console.log(`Exported to ${path.relative(process.cwd(), EXPORT_PATH)}`);
}
