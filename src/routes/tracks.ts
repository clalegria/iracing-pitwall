import { Router } from "express";
import db from "../database";

const router = Router();

router.get("/", (req, res) => {
  const tracks = db.prepare("SELECT id, name, country FROM tracks ORDER BY name").all();
  res.json(tracks);
});

router.post("/", (req, res) => {
  const { name, country } = req.body as { name?: string; country?: string };
  if (!name?.trim()) {
    res.status(400).json({ error: "Name is required" });
    return;
  }
  try {
    const result = db
      .prepare("INSERT INTO tracks (name, country) VALUES (?, ?)")
      .run(name.trim(), country?.trim() || null);
    res
      .status(201)
      .json({ id: result.lastInsertRowid, name: name.trim(), country: country?.trim() || null });
  } catch (err) {
    if (
      err instanceof Error &&
      (err as NodeJS.ErrnoException).code === "SQLITE_CONSTRAINT_UNIQUE"
    ) {
      res.status(409).json({ error: "A track with that name already exists" });
      return;
    }
    throw err;
  }
});

router.put("/:id", (req, res) => {
  const id = parseInt(req.params.id);
  const { name, country } = req.body as { name?: string; country?: string };
  if (!name?.trim()) {
    res.status(400).json({ error: "Name is required" });
    return;
  }
  try {
    const result = db
      .prepare("UPDATE tracks SET name = ?, country = ? WHERE id = ?")
      .run(name.trim(), country?.trim() || null, id);
    if (result.changes === 0) {
      res.status(404).json({ error: "Track not found" });
      return;
    }
    res.json({ id, name: name.trim(), country: country?.trim() || null });
  } catch (err) {
    if (
      err instanceof Error &&
      (err as NodeJS.ErrnoException).code === "SQLITE_CONSTRAINT_UNIQUE"
    ) {
      res.status(409).json({ error: "A track with that name already exists" });
      return;
    }
    throw err;
  }
});

router.delete("/:id", (req, res) => {
  const id = parseInt(req.params.id);
  const { count } = db.prepare("SELECT COUNT(*) AS count FROM laps WHERE track_id = ?").get(id) as {
    count: number;
  };
  if (count > 0) {
    res.status(409).json({ error: `Cannot delete: used by ${count} lap${count === 1 ? "" : "s"}` });
    return;
  }
  db.prepare("DELETE FROM tracks WHERE id = ?").run(id);
  res.json({ success: true });
});

export default router;
