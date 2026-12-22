import React, { useEffect, useRef, useState } from "react";
import { useCars } from "../../hooks/useCars";
import { useTracks } from "../../hooks/useTracks";
import { apiCall } from "../../utils/api";
import { formatLaptime } from "../../utils/formatLaptime";
import styles from "./ManageLaps.module.css";

interface LapRow {
  id: number;
  car_id: number;
  track_id: number;
  car: string;
  car_class: string | null;
  track: string;
  track_country: string | null;
  season: string;
  week: number | null;
  my_laptime_ms: number;
  benchmark_laptime_ms: number;
  gap_percent: number;
  setup_type: string | null;
}

// Parse "M:SS.mmm" or "MM:SS.mmm" → milliseconds. Returns null if invalid.
function parseLaptime(str: string): number | null {
  const m = str.trim().match(/^(\d{1,2}):(\d{2})\.(\d{3})$/);
  if (!m) return null;
  const min = parseInt(m[1]);
  const sec = parseInt(m[2]);
  const ms = parseInt(m[3]);
  if (sec >= 60) return null;
  const total = min * 60000 + sec * 1000 + ms;
  return total > 0 ? total : null;
}

function isValidSeason(s: string): boolean {
  return /^\d{4}S[1-4]$/.test(s.trim());
}

function validateForm(
  carId: string,
  trackId: string,
  season: string,
  week: string,
  myTime: string,
  benchTime: string,
): string | null {
  if (!carId) return "Car is required";
  if (!trackId) return "Track is required";
  if (!isValidSeason(season)) return "Season: use YYYYSx format, e.g. 2026S2 (x = 1–4)";
  const w = week.trim();
  if (w) {
    const n = parseInt(w);
    if (isNaN(n) || n < 1 || n > 13) return "Week must be 1–13";
  }
  if (parseLaptime(myTime) === null) return "My time: use M:SS.mmm, e.g. 1:34.567";
  if (parseLaptime(benchTime) === null) return "Benchmark: use M:SS.mmm, e.g. 1:34.567";
  return null;
}

function sortLaps(list: LapRow[]): LapRow[] {
  return [...list].sort(
    (a, b) => b.season.localeCompare(a.season) || (b.week ?? 0) - (a.week ?? 0),
  );
}

export default function ManageLaps() {
  const [laps, setLaps] = useState<LapRow[]>([]);
  const [lapsLoading, setLapsLoading] = useState(true);

  // Cars and tracks are read-only here — loaded via hooks, not mutated locally
  const { cars, loading: carsLoading } = useCars();
  const { tracks, loading: tracksLoading } = useTracks();

  const loading = lapsLoading || carsLoading || tracksLoading;

  // Add form
  const [addCarId, setAddCarId] = useState("");
  const [addTrackId, setAddTrackId] = useState("");
  const [addSeason, setAddSeason] = useState("");
  const [addWeek, setAddWeek] = useState("");
  const [addSetup, setAddSetup] = useState("Open");
  const [addMyTime, setAddMyTime] = useState("");
  const [addBenchTime, setAddBenchTime] = useState("");
  const [addError, setAddError] = useState("");

  // Edit row
  const [editId, setEditId] = useState<number | null>(null);
  const [editCarId, setEditCarId] = useState("");
  const [editTrackId, setEditTrackId] = useState("");
  const [editSeason, setEditSeason] = useState("");
  const [editWeek, setEditWeek] = useState("");
  const [editSetup, setEditSetup] = useState("Open");
  const [editMyTime, setEditMyTime] = useState("");
  const [editBenchTime, setEditBenchTime] = useState("");
  const [editError, setEditError] = useState("");

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});

  const addCarRef = useRef<HTMLSelectElement>(null);

  const existingSeasons = [...new Set(laps.map((l) => l.season))].sort().reverse();

  useEffect(() => {
    fetch("/api/laps")
      .then((r) => r.json())
      .then((data: LapRow[]) => {
        setLaps(sortLaps(data));
        setLapsLoading(false);
      })
      .catch(() => setLapsLoading(false));
  }, []);

  function clearRowError(id: number) {
    setRowErrors((prev) => {
      const n = { ...prev };
      delete n[id];
      return n;
    });
  }

  function buildPayload(
    carId: string,
    trackId: string,
    season: string,
    week: string,
    setup: string,
    myTime: string,
    benchTime: string,
  ) {
    return {
      car_id: parseInt(carId),
      track_id: parseInt(trackId),
      season: season.trim(),
      week: week.trim() ? parseInt(week.trim()) : null,
      setup_type: setup,
      my_laptime_ms: parseLaptime(myTime)!,
      benchmark_laptime_ms: parseLaptime(benchTime)!,
    };
  }

  async function handleAdd(e: { preventDefault(): void }) {
    e.preventDefault();
    const err = validateForm(addCarId, addTrackId, addSeason, addWeek, addMyTime, addBenchTime);
    if (err) {
      setAddError(err);
      return;
    }
    setAddError("");

    const { ok, body } = await apiCall("/api/laps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        buildPayload(addCarId, addTrackId, addSeason, addWeek, addSetup, addMyTime, addBenchTime),
      ),
    });

    if (ok) {
      setLaps((prev) => sortLaps([...prev, body as unknown as LapRow]));
      setAddCarId("");
      setAddTrackId("");
      setAddSeason("");
      setAddWeek("");
      setAddSetup("Open");
      setAddMyTime("");
      setAddBenchTime("");
      addCarRef.current?.focus();
    } else {
      setAddError(String(body.error ?? "Unknown error"));
    }
  }

  function startEdit(lap: LapRow) {
    setConfirmDeleteId(null);
    clearRowError(lap.id);
    setEditId(lap.id);
    setEditCarId(String(lap.car_id));
    setEditTrackId(String(lap.track_id));
    setEditSeason(lap.season);
    setEditWeek(lap.week != null ? String(lap.week) : "");
    setEditSetup(lap.setup_type ?? "Open");
    setEditMyTime(formatLaptime(lap.my_laptime_ms));
    setEditBenchTime(formatLaptime(lap.benchmark_laptime_ms));
    setEditError("");
  }

  function cancelEdit() {
    setEditId(null);
    setEditError("");
  }

  async function handleSave(id: number) {
    const err = validateForm(
      editCarId,
      editTrackId,
      editSeason,
      editWeek,
      editMyTime,
      editBenchTime,
    );
    if (err) {
      setEditError(err);
      return;
    }
    setEditError("");

    const { ok, body } = await apiCall(`/api/laps/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        buildPayload(
          editCarId,
          editTrackId,
          editSeason,
          editWeek,
          editSetup,
          editMyTime,
          editBenchTime,
        ),
      ),
    });

    if (ok) {
      setLaps((prev) => sortLaps(prev.map((l) => (l.id === id ? (body as unknown as LapRow) : l))));
      setEditId(null);
    } else {
      setEditError(String(body.error ?? "Unknown error"));
    }
  }

  function startDeleteConfirm(id: number) {
    setEditId(null);
    clearRowError(id);
    setConfirmDeleteId(id);
  }

  async function handleDelete(id: number) {
    const { ok, body } = await apiCall(`/api/laps/${id}`, { method: "DELETE" });
    if (ok) {
      setLaps((prev) => prev.filter((l) => l.id !== id));
      setConfirmDeleteId(null);
    } else {
      setConfirmDeleteId(null);
      setRowErrors((prev) => ({ ...prev, [id]: String(body.error ?? "Unknown error") }));
    }
  }

  if (loading) return <p className="note">Loading...</p>;

  return (
    <div>
      <datalist id="lap-seasons">
        {existingSeasons.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>

      <form className={styles.addForm} onSubmit={handleAdd}>
        <div className={styles.addRow}>
          <select
            ref={addCarRef}
            className="form-input"
            value={addCarId}
            onChange={(e) => {
              setAddCarId(e.target.value);
              setAddError("");
            }}
          >
            <option value="">— Car</option>
            {cars.map((c) => (
              <option key={c.id} value={c.id}>
                {c.class ? `${c.name} (${c.class})` : c.name}
              </option>
            ))}
          </select>
          <select
            className="form-input"
            value={addTrackId}
            onChange={(e) => {
              setAddTrackId(e.target.value);
              setAddError("");
            }}
          >
            <option value="">— Track</option>
            {tracks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <input
            list="lap-seasons"
            className={`form-input ${styles.seasonInput}`}
            placeholder="Season (e.g. 2026S2)"
            value={addSeason}
            onChange={(e) => {
              setAddSeason(e.target.value);
              setAddError("");
            }}
          />
          <input
            className={`form-input ${styles.weekInput}`}
            type="number"
            placeholder="Week"
            min={1}
            max={13}
            value={addWeek}
            onChange={(e) => {
              setAddWeek(e.target.value);
              setAddError("");
            }}
          />
          <select
            className={`form-input ${styles.setupInput}`}
            value={addSetup}
            onChange={(e) => setAddSetup(e.target.value)}
          >
            <option value="Open">Open</option>
            <option value="Fixed">Fixed</option>
          </select>
        </div>
        <div className={styles.addRow}>
          <input
            className={`form-input ${styles.timeInput}`}
            placeholder="My time (1:23.456)"
            value={addMyTime}
            onChange={(e) => {
              setAddMyTime(e.target.value);
              setAddError("");
            }}
          />
          <input
            className={`form-input ${styles.timeInput}`}
            placeholder="Benchmark (1:23.456)"
            value={addBenchTime}
            onChange={(e) => {
              setAddBenchTime(e.target.value);
              setAddError("");
            }}
          />
          <button type="submit" className="btn btn-primary">
            + Add
          </button>
        </div>
      </form>
      {addError && <p className={"formError"}>{addError}</p>}

      <p className={`note ${styles.lapCount}`}>
        {laps.length} lap{laps.length !== 1 ? "s" : ""}
      </p>

      <div className={styles.tableWrapper}>
        <table className={"manageTable"}>
          <thead>
            <tr>
              <th>Car</th>
              <th>Track</th>
              <th>Season</th>
              <th>Wk</th>
              <th>Setup</th>
              <th>My Time</th>
              <th>Benchmark</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {laps.length === 0 && (
              <tr>
                <td colSpan={8} className="note" style={{ textAlign: "center", padding: "1.5rem" }}>
                  No laps yet — add one above
                </td>
              </tr>
            )}
            {laps.map((lap) => {
              if (confirmDeleteId === lap.id) {
                return (
                  <tr key={lap.id}>
                    <td colSpan={7}>
                      {lap.car} @ {lap.track} — {lap.season}
                      <span className={"rowError"}> — Delete this lap?</span>
                    </td>
                    <td>
                      <div className={"actions"}>
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => handleDelete(lap.id)}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className="btn"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }

              // Normal row + optional expanded edit panel below
              const trackObj = tracks.find((t) => t.id === lap.track_id);
              const isEditing = editId === lap.id;
              return (
                <React.Fragment key={lap.id}>
                  <tr className={isEditing ? styles.editingRow : undefined}>
                    <td>
                      {lap.car}
                      {lap.car_class && <span className={styles.subLabel}> ({lap.car_class})</span>}
                    </td>
                    <td>
                      {trackObj?.country && (
                        <span
                          className={`fi fi-${trackObj.country.toLowerCase()}`}
                          style={{ marginRight: "0.4rem" }}
                        />
                      )}
                      {lap.track}
                    </td>
                    <td>{lap.season}</td>
                    <td>{lap.week ?? "—"}</td>
                    <td>{lap.setup_type ?? "—"}</td>
                    <td className={styles.timeCell}>{formatLaptime(lap.my_laptime_ms)}</td>
                    <td className={styles.timeCell}>{formatLaptime(lap.benchmark_laptime_ms)}</td>
                    <td>
                      {rowErrors[lap.id] && <p className={styles.editError}>{rowErrors[lap.id]}</p>}
                      <div className={"actions"}>
                        <button
                          type="button"
                          className="btn"
                          onClick={() => (isEditing ? cancelEdit() : startEdit(lap))}
                        >
                          {isEditing ? "Cancel" : "Edit"}
                        </button>
                        {!isEditing && (
                          <button
                            type="button"
                            className="btn btn-danger"
                            onClick={() => startDeleteConfirm(lap.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {isEditing && (
                    <tr key={`${lap.id}-edit`} className={styles.editPanelRow}>
                      <td colSpan={8}>
                        <div className={styles.editPanel}>
                          <div className={styles.addRow}>
                            <select
                              // biome-ignore lint/a11y/noAutofocus: the panel appears because the user just asked to edit
                              autoFocus
                              className="form-input"
                              value={editCarId}
                              onChange={(e) => {
                                setEditCarId(e.target.value);
                                setEditError("");
                              }}
                            >
                              {cars.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.class ? `${c.name} (${c.class})` : c.name}
                                </option>
                              ))}
                            </select>
                            <select
                              className="form-input"
                              value={editTrackId}
                              onChange={(e) => {
                                setEditTrackId(e.target.value);
                                setEditError("");
                              }}
                            >
                              {tracks.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.name}
                                </option>
                              ))}
                            </select>
                            <input
                              list="lap-seasons"
                              className={`form-input ${styles.seasonInput}`}
                              value={editSeason}
                              onChange={(e) => {
                                setEditSeason(e.target.value);
                                setEditError("");
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Escape") cancelEdit();
                              }}
                            />
                            <input
                              className={`form-input ${styles.weekInput}`}
                              type="number"
                              min={1}
                              max={13}
                              value={editWeek}
                              onChange={(e) => setEditWeek(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Escape") cancelEdit();
                              }}
                            />
                            <select
                              className={`form-input ${styles.setupInput}`}
                              value={editSetup}
                              onChange={(e) => setEditSetup(e.target.value)}
                            >
                              <option value="Open">Open</option>
                              <option value="Fixed">Fixed</option>
                            </select>
                          </div>
                          <div className={styles.addRow}>
                            <input
                              className={`form-input ${styles.timeInput}`}
                              value={editMyTime}
                              onChange={(e) => {
                                setEditMyTime(e.target.value);
                                setEditError("");
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Escape") cancelEdit();
                              }}
                            />
                            <input
                              className={`form-input ${styles.timeInput}`}
                              value={editBenchTime}
                              onChange={(e) => {
                                setEditBenchTime(e.target.value);
                                setEditError("");
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Escape") cancelEdit();
                              }}
                            />
                            <button
                              type="button"
                              className="btn btn-primary"
                              onClick={() => handleSave(lap.id)}
                            >
                              Save
                            </button>
                            <button type="button" className="btn" onClick={cancelEdit}>
                              Cancel
                            </button>
                          </div>
                          {editError && <p className={"formError"}>{editError}</p>}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
