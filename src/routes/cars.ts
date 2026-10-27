import { Router } from "express";
import db from "../database";

const router = Router();

router.get("/", (req, res) => {
  const cars = db.prepare("SELECT id, name, class FROM cars ORDER BY class, name").all();
  res.json(cars);
});

router.get("/classes", (req, res) => {
  const rows = db
    .prepare("SELECT DISTINCT class FROM cars WHERE class IS NOT NULL ORDER BY class")
    .all() as { class: string }[];
  res.json(rows.map((r) => r.class));
});

router.post("/", (req, res) => {
  const { name, class: carClass } = req.body as { name?: string; class?: string };
  if (!name?.trim()) {
    res.status(400).json({ error: "Name is required" });
    return;
  }
  try {
    const result = db
      .prepare("INSERT INTO cars (name, class) VALUES (?, ?)")
      .run(name.trim(), carClass?.trim() || null);
    res
      .status(201)
      .json({ id: result.lastInsertRowid, name: name.trim(), class: carClass?.trim() || null });
  } catch (err) {
    if (
      err instanceof Error &&
      (err as NodeJS.ErrnoException).code === "SQLITE_CONSTRAINT_UNIQUE"
    ) {
      res.status(409).json({ error: "A car with that name already exists" });
      return;
    }
    throw err;
  }
});

router.put("/:id", (req, res) => {
  const id = parseInt(req.params.id);
  const { name, class: carClass } = req.body as { name?: string; class?: string };
  if (!name?.trim()) {
    res.status(400).json({ error: "Name is required" });
    return;
  }
  try {
    const result = db
      .prepare("UPDATE cars SET name = ?, class = ? WHERE id = ?")
      .run(name.trim(), carClass?.trim() || null, id);
    if (result.changes === 0) {
      res.status(404).json({ error: "Car not found" });
      return;
    }
    res.json({ id, name: name.trim(), class: carClass?.trim() || null });
  } catch (err) {
    if (
      err instanceof Error &&
      (err as NodeJS.ErrnoException).code === "SQLITE_CONSTRAINT_UNIQUE"
    ) {
      res.status(409).json({ error: "A car with that name already exists" });
      return;
    }
    throw err;
  }
});

router.delete("/:id", (req, res) => {
  const id = parseInt(req.params.id);
  const { count } = db.prepare("SELECT COUNT(*) AS count FROM laps WHERE car_id = ?").get(id) as {
    count: number;
  };
  if (count > 0) {
    res.status(409).json({ error: `Cannot delete: used by ${count} lap${count === 1 ? "" : "s"}` });
    return;
  }
  db.prepare("DELETE FROM cars WHERE id = ?").run(id);
  res.json({ success: true });
});

export default router;
