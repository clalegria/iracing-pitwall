import { useState, useEffect, useRef } from 'react'
import styles from './ManageTracks.module.css'

interface Track {
  id: number
  name: string
}


export default function ManageTracks() {
  const [tracks, setTracks] = useState<Track[]>([])
  const [loading, setLoading] = useState(true)

  // Add form
  const [addValue, setAddValue] = useState('')
  const [addError, setAddError] = useState('')

  // Rename — only one row at a time
  const [editId, setEditId] = useState<number | null>(null)
  const [editValue, setEditValue] = useState('')
  const [editError, setEditError] = useState('')

  // Delete confirm — only one row at a time
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)

  // Per-row errors (e.g. blocked delete attempt)
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({})

  const addInputRef = useRef<HTMLInputElement>(null)

  // Wraps fetch so JSON parse errors and network failures both surface as { ok: false, body: { error } }
  async function apiCall(url: string, options?: RequestInit): Promise<{ ok: boolean; body: Record<string, unknown> }> {
    try {
      const res = await fetch(url, options)
      const body = await res.json().catch(() => ({ error: `Server error ${res.status} — try restarting the backend` }))
      return { ok: res.ok, body }
    } catch {
      return { ok: false, body: { error: 'Network error — is the backend server running?' } }
    }
  }

  function loadTracks() {
    fetch('/api/tracks')
      .then(r => r.json())
      .then((data: Track[]) => {
        setTracks(data)
        setLoading(false)
      })
  }

  useEffect(() => { loadTracks() }, [])

  function clearRowError(id: number) {
    setRowErrors(prev => { const next = { ...prev }; delete next[id]; return next })
  }

  function sortedInsert(list: Track[], track: Track): Track[] {
    return [...list, track].sort((a, b) => a.name.localeCompare(b.name))
  }

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const name = addValue.trim()
    if (!name) { setAddError('Name is required'); return }
    setAddError('')

    const { ok, body } = await apiCall('/api/tracks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })

    if (ok) {
      setTracks(prev => sortedInsert(prev, body as unknown as Track))
      setAddValue('')
      addInputRef.current?.focus()
    } else {
      setAddError(String(body.error ?? 'Unknown error'))
    }
  }

  function startEdit(track: Track) {
    setConfirmDeleteId(null)
    clearRowError(track.id)
    setEditId(track.id)
    setEditValue(track.name)
    setEditError('')
  }

  function cancelEdit() {
    setEditId(null)
    setEditError('')
  }

  async function handleSave(id: number) {
    const name = editValue.trim()
    if (!name) { setEditError('Name is required'); return }
    setEditError('')

    const { ok, body } = await apiCall(`/api/tracks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })

    if (ok) {
      setTracks(prev =>
        [...prev.map(t => t.id === id ? { ...t, name } : t)]
          .sort((a, b) => a.name.localeCompare(b.name))
      )
      setEditId(null)
    } else {
      setEditError(String(body.error ?? 'Unknown error'))
    }
  }

  function startDeleteConfirm(id: number) {
    setEditId(null)
    clearRowError(id)
    setConfirmDeleteId(id)
  }

  async function handleDelete(id: number) {
    const { ok, body } = await apiCall(`/api/tracks/${id}`, { method: 'DELETE' })

    if (ok) {
      setTracks(prev => prev.filter(t => t.id !== id))
      setConfirmDeleteId(null)
    } else {
      setConfirmDeleteId(null)
      setRowErrors(prev => ({ ...prev, [id]: String(body.error ?? 'Unknown error') }))
    }
  }

  if (loading) return <p className="note">Loading tracks...</p>

  return (
    <div>
      <form className={styles.addForm} onSubmit={handleAdd}>
        <input
          ref={addInputRef}
          className="form-input"
          type="text"
          placeholder="Track name"
          value={addValue}
          onChange={e => { setAddValue(e.target.value); setAddError('') }}
        />
        <button type="submit" className="btn btn-primary">+ Add</button>
      </form>
      {addError && <p className={styles.formError}>{addError}</p>}

      <p className={`note ${styles.trackCount}`}>
        {tracks.length} track{tracks.length !== 1 ? 's' : ''}
      </p>

      <table className={styles.trackTable}>
        <thead>
          <tr>
            <th>Name</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {tracks.map(track => {
            if (editId === track.id) {
              return (
                <tr key={track.id}>
                  <td>
                    <input
                      className="form-input"
                      type="text"
                      value={editValue}
                      autoFocus
                      onChange={e => { setEditValue(e.target.value); setEditError('') }}
                      onKeyDown={e => {
                        if (e.key === 'Enter') handleSave(track.id)
                        if (e.key === 'Escape') cancelEdit()
                      }}
                    />
                    {editError && <span className={styles.rowError}> {editError}</span>}
                  </td>
                  <td>
                    <div className={styles.actions}>
                      <button className="btn btn-primary" onClick={() => handleSave(track.id)}>Save</button>
                      <button className="btn" onClick={cancelEdit}>Cancel</button>
                    </div>
                  </td>
                </tr>
              )
            }

            if (confirmDeleteId === track.id) {
              return (
                <tr key={track.id}>
                  <td>
                    {track.name}
                    <span className={styles.rowError}> — Delete this track?</span>
                  </td>
                  <td>
                    <div className={styles.actions}>
                      <button className="btn btn-danger" onClick={() => handleDelete(track.id)}>Confirm</button>
                      <button className="btn" onClick={() => setConfirmDeleteId(null)}>Cancel</button>
                    </div>
                  </td>
                </tr>
              )
            }

            return (
              <tr key={track.id}>
                <td>
                  {track.name}
                  {rowErrors[track.id] && <span className={styles.rowError}> — {rowErrors[track.id]}</span>}
                </td>
                <td>
                  <div className={styles.actions}>
                    <button className="btn" onClick={() => startEdit(track)}>Rename</button>
                    <button className="btn btn-danger" onClick={() => startDeleteConfirm(track.id)}>Delete</button>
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
