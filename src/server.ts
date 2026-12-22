import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { exportData } from "./export";
import carsRouter from "./routes/cars";
import lapsRouter from "./routes/laps";
import tracksRouter from "./routes/tracks";

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

app.use(cors());
app.use(express.json());

// After every successful write, rewrite the export so the committed JSON can't fall behind.
app.use((req, res, next) => {
  if (req.method !== "GET") {
    res.on("finish", () => {
      if (res.statusCode >= 400) return;
      try {
        exportData();
      } catch (err) {
        console.error(`[${new Date().toISOString()}] Export failed:`, err);
      }
    });
  }
  next();
});

app.get("/", (_req, res) => {
  res.json({ message: "Pitwall is running" });
});

app.use("/laps", lapsRouter);
app.use("/cars", carsRouter);
app.use("/tracks", tracksRouter);

// Global error handler — catches any unhandled throw from route handlers.
// Without this, Express would crash the Node process on unexpected errors.
// Must be defined last, after all routes, and must have 4 parameters.
app.use((err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(`[${new Date().toISOString()}] Unhandled error on ${req.method} ${req.path}:`, err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
