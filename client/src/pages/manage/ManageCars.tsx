import { useEffect, useRef, useState } from "react";
import type { Car } from "../../hooks/useCars";
import { useCars } from "../../hooks/useCars";
import { apiCall } from "../../utils/api";
import styles from "./ManageCars.module.css";

function sortCars(list: Car[]): Car[] {
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}

export default function ManageCars() {
  const { cars: fetchedCars, loading } = useCars();
  const [cars, setCars] = useState<Car[]>([]);

  // Copy hook data into local state once loaded so CRUD mutations can update it
  useEffect(() => {
    if (!loading) setCars(sortCars(fetchedCars));
  }, [loading, fetchedCars]);

  // Add form
  const [addName, setAddName] = useState("");
  const [addClass, setAddClass] = useState("");
  const [addError, setAddError] = useState("");

  // Inline name edit — only one row at a time
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editError, setEditError] = useState("");

  // In-progress class edits (before blur)
  const [classInputs, setClassInputs] = useState<Record<number, string>>({});
  // Original class value captured on focus — used to restore if user blurs without selecting
  const [classPrefocus, setClassPrefocus] = useState<Record<number, string | null>>({});

  // Delete confirm — only one row at a time
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Per-row errors (failed save, blocked delete)
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});

  const addNameRef = useRef<HTMLInputElement>(null);

  // Derived: distinct classes for datalist autocomplete
  const existingClasses = [
    ...new Set(cars.map((c) => c.class).filter((c): c is string => c !== null)),
  ].sort();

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

    const { ok, body } = await apiCall("/api/cars", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, class: addClass.trim() || null }),
    });

    if (ok) {
      setCars((prev) => sortCars([...prev, body as unknown as Car]));
      setAddName("");
      setAddClass("");
      addNameRef.current?.focus();
    } else {
      setAddError(String(body.error ?? "Unknown error"));
    }
  }

  function startEdit(car: Car) {
    setConfirmDeleteId(null);
    clearRowError(car.id);
    setEditId(car.id);
    setEditName(car.name);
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

    const car = cars.find((c) => c.id === id)!;
    const { ok, body } = await apiCall(`/api/cars/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, class: car.class }),
    });

    if (ok) {
      setCars((prev) => sortCars(prev.map((c) => (c.id === id ? { ...c, name } : c))));
      setEditId(null);
    } else {
      setEditError(String(body.error ?? "Unknown error"));
    }
  }

  async function handleClassBlur(car: Car) {
    const newClass = (classInputs[car.id] ?? car.class ?? "").trim() || null;
    const prefocus = classPrefocus[car.id];

    // Clean up local state regardless
    setClassInputs((prev) => {
      const n = { ...prev };
      delete n[car.id];
      return n;
    });
    setClassPrefocus((prev) => {
      const n = { ...prev };
      delete n[car.id];
      return n;
    });

    // Safeguard: if user focused and blurred without selecting anything (value is empty
    // but the car had a class before), restore the original — don't treat as intentional clear
    if (newClass === null && prefocus !== null) return;

    if (newClass === car.class) return; // no change, skip PUT

    await saveClass(car, newClass);
  }

  async function saveClass(car: Car, newClass: string | null) {
    clearRowError(car.id);
    const { ok, body } = await apiCall(`/api/cars/${car.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: car.name, class: newClass }),
    });
    if (ok) {
      setCars((prev) =>
        sortCars(prev.map((c) => (c.id === car.id ? { ...c, class: newClass } : c))),
      );
    } else {
      setRowErrors((prev) => ({ ...prev, [car.id]: String(body.error ?? "Unknown error") }));
    }
  }

  function startDeleteConfirm(id: number) {
    setEditId(null);
    clearRowError(id);
    setConfirmDeleteId(id);
  }

  async function handleDelete(id: number) {
    const { ok, body } = await apiCall(`/api/cars/${id}`, { method: "DELETE" });

    if (ok) {
      setCars((prev) => prev.filter((c) => c.id !== id));
      setConfirmDeleteId(null);
    } else {
      setConfirmDeleteId(null);
      setRowErrors((prev) => ({ ...prev, [id]: String(body.error ?? "Unknown error") }));
    }
  }

  if (loading) return <p className="note">Loading cars...</p>;

  return (
    <div>
      {/* Datalist for class autocomplete — referenced by list="car-classes" on inputs */}
      <datalist id="car-classes">
        {existingClasses.map((cls) => (
          <option key={cls} value={cls} />
        ))}
      </datalist>

      <form className={styles.addForm} onSubmit={handleAdd}>
        <input
          ref={addNameRef}
          className="form-input"
          type="text"
          placeholder="Car name"
          value={addName}
          onChange={(e) => {
            setAddName(e.target.value);
            setAddError("");
          }}
        />
        <input
          list="car-classes"
          className={`form-input ${styles.classInput}`}
          type="text"
          placeholder="Class (optional)"
          value={addClass}
          onChange={(e) => setAddClass(e.target.value)}
        />
        <button type="submit" className="btn btn-primary">
          + Add
        </button>
      </form>
      {addError && <p className={"formError"}>{addError}</p>}

      <p className={`note ${styles.carCount}`}>
        {cars.length} car{cars.length !== 1 ? "s" : ""} — click a name to edit it
      </p>

      <table className={"manageTable"}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Class</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {cars.length === 0 && (
            <tr>
              <td colSpan={3} className="note" style={{ textAlign: "center", padding: "1.5rem" }}>
                No cars yet — add one above
              </td>
            </tr>
          )}
          {cars.map((car) => {
            if (confirmDeleteId === car.id) {
              return (
                <tr key={car.id}>
                  <td colSpan={2}>
                    {car.name}
                    <span className={"rowError"}> — Delete this car?</span>
                  </td>
                  <td>
                    <div className={"actions"}>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => handleDelete(car.id)}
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

            const isEditing = editId === car.id;

            return (
              <tr key={car.id}>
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
                      onBlur={() => handleSave(car.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.currentTarget.blur();
                        if (e.key === "Escape") cancelEdit();
                      }}
                    />
                  ) : (
                    <button type="button" className="nameCell" onClick={() => startEdit(car)}>
                      {car.name}
                    </button>
                  )}
                  {isEditing && editError && <span className={"rowError"}> {editError}</span>}
                  {!isEditing && rowErrors[car.id] && (
                    <span className={"rowError"}> — {rowErrors[car.id]}</span>
                  )}
                </td>
                <td>
                  <div className={styles.classCell}>
                    <input
                      list="car-classes"
                      className={`form-input ${styles.classInput}`}
                      placeholder="No class"
                      value={classInputs[car.id] ?? car.class ?? ""}
                      onFocus={() => {
                        setClassPrefocus((prev) => ({ ...prev, [car.id]: car.class }));
                        setClassInputs((prev) => ({ ...prev, [car.id]: "" }));
                      }}
                      onChange={(e) =>
                        setClassInputs((prev) => ({ ...prev, [car.id]: e.target.value }))
                      }
                      onBlur={() => handleClassBlur(car)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.currentTarget.blur();
                      }}
                    />
                    {car.class !== null && (
                      <button
                        type="button"
                        className="btn"
                        aria-label={`Clear the class of ${car.name}`}
                        onClick={() => saveClass(car, null)}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </td>
                <td>
                  <div className={"actions"}>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => startDeleteConfirm(car.id)}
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
