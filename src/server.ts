import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import carsRouter from "./routes/cars";
import lapsRouter from "./routes/laps";
import tracksRouter from "./routes/tracks";

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

app.use(cors());
app.use(express.json());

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
