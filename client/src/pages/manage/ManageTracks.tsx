import { useEffect, useRef, useState } from "react";
import type { Track } from "../../hooks/useTracks";
import { useTracks } from "../../hooks/useTracks";
import { apiCall } from "../../utils/api";
import { COUNTRIES } from "../../utils/countries";
import styles from "./ManageTracks.module.css";

function CountrySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select className="form-input" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">— Country</option>
      {COUNTRIES.map((c) => (
        <option key={c.code} value={c.code}>
          {c.name}
        </option>
      ))}
    </select>
  );
}

function sortByName(list: Track[]): Track[] {
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}

export default function ManageTracks() {
  const { tracks: fetchedTracks, loading } = useTracks();
  const [tracks, setTracks] = useState<Track[]>([]);

  // Copy hook data into local state once loaded so CRUD mutations can update it
  useEffect(() => {
    if (!loading) setTracks(sortByName(fetchedTracks));
  }, [loading, fetchedTracks]);

  // Add form
  const [addName, setAddName] = useState("");
  const [addCountry, setAddCountry] = useState("");
  const [addError, setAddError] = useState("");

  // Inline name edit — only one row at a time
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editError, setEditError] = useState("");

  // Delete confirm — only one row at a time
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Per-row errors (e.g. blocked delete attempt, failed country update)
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});

  const addInputRef = useRef<HTMLInputElement>(null);

  function clearRowError(id: number) {
    setRowErrors((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  async function handleAdd(e: { preventDefault(): void }) {
    e.preventDefault();
    const name = addName.trim();
    if (!name) {
      setAddError("Name is required");
      return;
    }
    setAddError("");

    const { ok, body } = await apiCall("/api/tracks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, country: addCountry || null }),
    });

    if (ok) {
      setTracks((prev) => sortByName([...prev, body as unknown as Track]));
      setAddName("");
      setAddCountry("");
      addInputRef.current?.focus();
    } else {
      setAddError(String(body.error ?? "Unknown error"));
    }
  }

  function startEdit(track: Track) {
    setConfirmDeleteId(null);
    clearRowError(track.id);
    setEditId(track.id);
    setEditName(track.name);
    setEditError("");
  }

  function cancelEdit() {
    setEditId(null);
    setEditError("");
  }

  async function handleSave(id: number) {
    const name = editName.trim();
    if (!name) {
      setEditError("Name is required");
      return;
    }
    setEditError("");

    const track = tracks.find((t) => t.id === id)!;
    const { ok, body } = await apiCall(`/api/tracks/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, country: track.country }),
    });

    if (ok) {
      setTracks((prev) => sortByName(prev.map((t) => (t.id === id ? { ...t, name } : t))));
      setEditId(null);
    } else {
      setEditError(String(body.error ?? "Unknown error"));
    }
  }

  async function updateCountry(id: number, newCountry: string) {
    const track = tracks.find((t) => t.id === id)!;
    const { ok, body } = await apiCall(`/api/tracks/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: track.name, country: newCountry || null }),
    });
    if (ok) {
      setTracks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, country: newCountry || null } : t)),
      );
    } else {
      setRowErrors((prev) => ({ ...prev, [id]: String(body.error ?? "Unknown error") }));
    }
  }

  function startDeleteConfirm(id: number) {
    setEditId(null);
    clearRowError(id);
    setConfirmDeleteId(id);
  }

  async function handleDelete(id: number) {
    const { ok, body } = await apiCall(`/api/tracks/${id}`, { method: "DELETE" });

    if (ok) {
      setTracks((prev) => prev.filter((t) => t.id !== id));
      setConfirmDeleteId(null);
    } else {
      setConfirmDeleteId(null);
      setRowErrors((prev) => ({ ...prev, [id]: String(body.error ?? "Unknown error") }));
    }
  }

  if (loading) return <p className="note">Loading tracks...</p>;

  return (
    <div>
      <form className={styles.addForm} onSubmit={handleAdd}>
        <input
          ref={addInputRef}
          className="form-input"
          type="text"
          placeholder="Track name"
          value={addName}
          onChange={(e) => {
            setAddName(e.target.value);
            setAddError("");
          }}
        />
        <CountrySelect value={addCountry} onChange={setAddCountry} />
        <button type="submit" className="btn btn-primary">
          + Add
        </button>
      </form>
      {addError && <p className={"formError"}>{addError}</p>}

      <p className={`note ${styles.trackCount}`}>
        {tracks.length} track{tracks.length !== 1 ? "s" : ""} — click a name to edit it
      </p>

      <table className={"manageTable"}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Country</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {tracks.length === 0 && (
            <tr>
              <td colSpan={3} className="note" style={{ textAlign: "center", padding: "1.5rem" }}>
                No tracks yet — add one above
              </td>
            </tr>
          )}
          {tracks.map((track) => {
            if (confirmDeleteId === track.id) {
              return (
                <tr key={track.id}>
                  <td colSpan={2}>
                    {track.name}
                    <span className={"rowError"}> — Delete this track?</span>
                  </td>
                  <td>
                    <div className={"actions"}>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => handleDelete(track.id)}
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

            const isEditing = editId === track.id;

            return (
              <tr key={track.id}>
                <td>
                  {isEditing ? (
                    <input
                      className="form-input"
                      value={editName}
                      // biome-ignore lint/a11y/noAutofocus: the box appears because the user just asked to edit
                      autoFocus
                      onChange={(e) => {
                        setEditName(e.target.value);
                        setEditError("");
                      }}
                      onBlur={() => handleSave(track.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.currentTarget.blur();
                        if (e.key === "Escape") cancelEdit();
                      }}
                    />
                  ) : (
                    <button type="button" className="nameCell" onClick={() => startEdit(track)}>
                      {track.name}
                    </button>
                  )}
                  {isEditing && editError && <span className={"rowError"}> {editError}</span>}
                  {!isEditing && rowErrors[track.id] && (
                    <span className={"rowError"}> — {rowErrors[track.id]}</span>
                  )}
                </td>
                <td className={styles.countryCell}>
                  {track.country && (
                    <span
                      className={`fi fi-${track.country.toLowerCase()}`}
                      style={{ marginRight: "0.4rem" }}
                    />
                  )}
                  <CountrySelect
                    value={track.country ?? ""}
                    onChange={(v) => updateCountry(track.id, v)}
                  />
                </td>
                <td>
                  <div className={"actions"}>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => startDeleteConfirm(track.id)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
