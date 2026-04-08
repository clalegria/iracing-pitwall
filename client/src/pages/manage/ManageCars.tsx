import { useState, useEffect, useRef } from 'react'
import styles from './ManageCars.module.css'

interface Car {
  id: number
  name: string
  class: string | null
}

export default function ManageCars() {
  const [cars, setCars] = useState<Car[]>([])
  const [loading, setLoading] = useState(true)

  // Add form
  const [addName, setAddName] = useState('')
  const [addClass, setAddClass] = useState('')
  const [addError, setAddError] = useState('')

  // Inline name edit — only one row at a time
  const [editId, setEditId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editError, setEditError] = useState('')

  // In-progress class edits (before blur)
  const [classInputs, setClassInputs] = useState<Record<number, string>>({})
  // Original class value captured on focus — used to restore if user blurs without selecting
  const [classPrefocus, setClassPrefocus] = useState<Record<number, string | null>>({})

  // Delete confirm — only one row at a time
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)

  // Per-row errors (failed save, blocked delete)
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({})

  const addNameRef = useRef<HTMLInputElement>(null)

  // Derived: distinct classes for datalist autocomplete
  const existingClasses = [...new Set(
    cars.map(c => c.class).filter((c): c is string => c !== null)
  )].sort()

  async function apiCall(url: string, options?: RequestInit): Promise<{ ok: boolean; body: Record<string, unknown> }> {
    try {
      const res = await fetch(url, options)
      const body = await res.json().catch(() => ({ error: `Server error ${res.status} — try restarting the backend` }))
      return { ok: res.ok, body }
    } catch {
      return { ok: false, body: { error: 'Network error — is the backend server running?' } }
    }
  }

  function loadCars() {
    fetch('/api/cars')
      .then(r => r.json())
      .then((data: Car[]) => {
        setCars(sortCars(data))
        setLoading(false)
      })
  }

  useEffect(() => { loadCars() }, [])

  function clearRowError(id: number) {
    setRowErrors(prev => { const next = { ...prev }; delete next[id]; return next })
  }

  function sortCars(list: Car[]): Car[] {
    return [...list].sort((a, b) => a.name.localeCompare(b.name))
  }

  async function handleAdd(e: { preventDefault(): void }) {
    e.preventDefault()
    const name = addName.trim()
    if (!name) { setAddError('Name is required'); return }
    setAddError('')

    const { ok, body } = await apiCall('/api/cars', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, class: addClass.trim() || null }),
    })

    if (ok) {
      setCars(prev => sortCars([...prev, body as unknown as Car]))
      setAddName('')
      setAddClass('')
      addNameRef.current?.focus()
    } else {
      setAddError(String(body.error ?? 'Unknown error'))
    }
  }

  function startEdit(car: Car) {
    setConfirmDeleteId(null)
    clearRowError(car.id)
    setEditId(car.id)
    setEditName(car.name)
    setEditError('')
  }

  function cancelEdit() {
    setEditId(null)
    setEditError('')
  }

  async function handleSave(id: number) {
    const name = editName.trim()
    if (!name) { setEditError('Name is required'); return }
    setEditError('')

    const car = cars.find(c => c.id === id)!
    const { ok, body } = await apiCall(`/api/cars/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, class: car.class }),
    })

    if (ok) {
      setCars(prev => sortCars(prev.map(c => c.id === id ? { ...c, name } : c)))
      setEditId(null)
    } else {
      setEditError(String(body.error ?? 'Unknown error'))
    }
  }

  async function handleClassBlur(car: Car) {
    const newClass = (classInputs[car.id] ?? car.class ?? '').trim() || null
    const prefocus = classPrefocus[car.id]

    // Clean up local state regardless
    setClassInputs(prev => { const n = { ...prev }; delete n[car.id]; return n })
    setClassPrefocus(prev => { const n = { ...prev }; delete n[car.id]; return n })

    // Safeguard: if user focused and blurred without selecting anything (value is empty
    // but the car had a class before), restore the original — don't treat as intentional clear
    if (newClass === null && prefocus !== null) return

    if (newClass === car.class) return  // no change, skip PUT

    const { ok, body } = await apiCall(`/api/cars/${car.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: car.name, class: newClass }),
    })
    if (ok) {
      setCars(prev => sortCars(prev.map(c => c.id === car.id ? { ...c, class: newClass } : c)))
    } else {
      setRowErrors(prev => ({ ...prev, [car.id]: String(body.error ?? 'Unknown error') }))
    }
  }

  function startDeleteConfirm(id: number) {
    setEditId(null)
    clearRowError(id)
    setConfirmDeleteId(id)
  }

  async function handleDelete(id: number) {
    const { ok, body } = await apiCall(`/api/cars/${id}`, { method: 'DELETE' })

    if (ok) {
      setCars(prev => prev.filter(c => c.id !== id))
      setConfirmDeleteId(null)
    } else {
      setConfirmDeleteId(null)
      setRowErrors(prev => ({ ...prev, [id]: String(body.error ?? 'Unknown error') }))
    }
  }

  if (loading) return <p className="note">Loading cars...</p>

  return (
    <div>
      {/* Datalist for class autocomplete — referenced by list="car-classes" on inputs */}
      <datalist id="car-classes">
        {existingClasses.map(cls => <option key={cls} value={cls} />)}
      </datalist>

      <form className={styles.addForm} onSubmit={handleAdd}>
        <input
          ref={addNameRef}
          className="form-input"
          type="text"
          placeholder="Car name"
          value={addName}
          onChange={e => { setAddName(e.target.value); setAddError('') }}
        />
        <input
          list="car-classes"
          className={`form-input ${styles.classInput}`}
          type="text"
          placeholder="Class (optional)"
          value={addClass}
          onChange={e => setAddClass(e.target.value)}
        />
        <button type="submit" className="btn btn-primary">+ Add</button>
      </form>
      {addError && <p className={styles.formError}>{addError}</p>}

      <p className={`note ${styles.carCount}`}>
        {cars.length} car{cars.length !== 1 ? 's' : ''} — click a name to edit it
      </p>

      <table className={styles.carTable}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Class</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {cars.map(car => {
            if (confirmDeleteId === car.id) {
              return (
                <tr key={car.id}>
                  <td colSpan={2}>
                    {car.name}
                    <span className={styles.rowError}> — Delete this car?</span>
                  </td>
                  <td>
                    <div className={styles.actions}>
                      <button className="btn btn-danger" onClick={() => handleDelete(car.id)}>Confirm</button>
                      <button className="btn" onClick={() => setConfirmDeleteId(null)}>Cancel</button>
                    </div>
                  </td>
                </tr>
              )
            }

            const isEditing = editId === car.id

            return (
              <tr key={car.id}>
                <td
                  className={isEditing ? undefined : styles.nameCell}
                  onClick={isEditing ? undefined : () => startEdit(car)}
                >
                  {isEditing
                    ? <input
                        className="form-input"
                        value={editName}
                        autoFocus
                        onChange={e => { setEditName(e.target.value); setEditError('') }}
                        onBlur={() => handleSave(car.id)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') e.currentTarget.blur()
                          if (e.key === 'Escape') cancelEdit()
                        }}
                      />
                    : car.name
                  }
                  {isEditing && editError && <span className={styles.rowError}> {editError}</span>}
                  {!isEditing && rowErrors[car.id] && <span className={styles.rowError}> — {rowErrors[car.id]}</span>}
                </td>
                <td>
                  <input
                    list="car-classes"
                    className={`form-input ${styles.classInput}`}
                    placeholder="No class"
                    value={classInputs[car.id] ?? car.class ?? ''}
                    onFocus={() => {
                      setClassPrefocus(prev => ({ ...prev, [car.id]: car.class }))
                      setClassInputs(prev => ({ ...prev, [car.id]: '' }))
                    }}
                    onChange={e => setClassInputs(prev => ({ ...prev, [car.id]: e.target.value }))}
                    onBlur={() => handleClassBlur(car)}
                    onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
                  />
                </td>
                <td>
                  <div className={styles.actions}>
                    <button className="btn btn-danger" onClick={() => startDeleteConfirm(car.id)}>Delete</button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
