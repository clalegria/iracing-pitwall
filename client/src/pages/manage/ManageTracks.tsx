import { useState, useEffect, useRef } from 'react'
import styles from './ManageTracks.module.css'

interface Track {
  id: number
  name: string
  country: string | null
}

const COUNTRIES: { code: string; name: string }[] = [
  { code: 'AU', name: 'Australia' },
  { code: 'AT', name: 'Austria' },
  { code: 'BH', name: 'Bahrain' },
  { code: 'BE', name: 'Belgium' },
  { code: 'BR', name: 'Brazil' },
  { code: 'CA', name: 'Canada' },
  { code: 'CN', name: 'China' },
  { code: 'CZ', name: 'Czech Republic' },
  { code: 'FR', name: 'France' },
  { code: 'DE', name: 'Germany' },
  { code: 'HU', name: 'Hungary' },
  { code: 'IN', name: 'India' },
  { code: 'IT', name: 'Italy' },
  { code: 'JP', name: 'Japan' },
  { code: 'MX', name: 'Mexico' },
  { code: 'MC', name: 'Monaco' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'PT', name: 'Portugal' },
  { code: 'SA', name: 'Saudi Arabia' },
  { code: 'SG', name: 'Singapore' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'ES', name: 'Spain' },
  { code: 'SE', name: 'Sweden' },
  { code: 'AE', name: 'UAE' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States' },
]


function CountrySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select className="form-input" value={value} onChange={e => onChange(e.target.value)}>
      <option value="">— Country</option>
      {COUNTRIES.map(c => (
        <option key={c.code} value={c.code}>{c.name}</option>
      ))}
    </select>
  )
}

export default function ManageTracks() {
  const [tracks, setTracks] = useState<Track[]>([])
  const [loading, setLoading] = useState(true)

  // Add form
  const [addName, setAddName] = useState('')
  const [addCountry, setAddCountry] = useState('')
  const [addError, setAddError] = useState('')

  // Inline name edit — only one row at a time
  const [editId, setEditId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editError, setEditError] = useState('')

  // Delete confirm — only one row at a time
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)

  // Per-row errors (e.g. blocked delete attempt, failed country update)
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({})

  const addInputRef = useRef<HTMLInputElement>(null)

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

  function sortByName(list: Track[]): Track[] {
    return [...list].sort((a, b) => a.name.localeCompare(b.name))
  }

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const name = addName.trim()
    if (!name) { setAddError('Name is required'); return }
    setAddError('')

    const { ok, body } = await apiCall('/api/tracks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, country: addCountry || null }),
    })

    if (ok) {
      setTracks(prev => sortByName([...prev, body as unknown as Track]))
      setAddName('')
      setAddCountry('')
      addInputRef.current?.focus()
    } else {
      setAddError(String(body.error ?? 'Unknown error'))
    }
  }

  function startEdit(track: Track) {
    setConfirmDeleteId(null)
    clearRowError(track.id)
    setEditId(track.id)
    setEditName(track.name)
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

    const track = tracks.find(t => t.id === id)!
    const { ok, body } = await apiCall(`/api/tracks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, country: track.country }),
    })

    if (ok) {
      setTracks(prev => sortByName(prev.map(t => t.id === id ? { ...t, name } : t)))
      setEditId(null)
    } else {
      setEditError(String(body.error ?? 'Unknown error'))
    }
  }

  async function updateCountry(id: number, newCountry: string) {
    const track = tracks.find(t => t.id === id)!
    const { ok, body } = await apiCall(`/api/tracks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: track.name, country: newCountry || null }),
    })
    if (ok) {
      setTracks(prev => prev.map(t => t.id === id ? { ...t, country: newCountry || null } : t))
    } else {
      setRowErrors(prev => ({ ...prev, [id]: String(body.error ?? 'Unknown error') }))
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
          value={addName}
          onChange={e => { setAddName(e.target.value); setAddError('') }}
        />
        <CountrySelect value={addCountry} onChange={setAddCountry} />
        <button type="submit" className="btn btn-primary">+ Add</button>
      </form>
      {addError && <p className={styles.formError}>{addError}</p>}

      <p className={`note ${styles.trackCount}`}>
        {tracks.length} track{tracks.length !== 1 ? 's' : ''} — click a name to edit it
      </p>

      <table className={styles.trackTable}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Country</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {tracks.map(track => {
            if (confirmDeleteId === track.id) {
              return (
                <tr key={track.id}>
                  <td colSpan={2}>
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

            const isEditing = editId === track.id

            return (
              <tr key={track.id}>
                <td
                  className={isEditing ? undefined : styles.nameCell}
                  onClick={isEditing ? undefined : () => startEdit(track)}
                >
                  {isEditing
                    ? <input
                        className="form-input"
                        value={editName}
                        autoFocus
                        onChange={e => { setEditName(e.target.value); setEditError('') }}
                        onBlur={() => handleSave(track.id)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') e.currentTarget.blur()
                          if (e.key === 'Escape') cancelEdit()
                        }}
                      />
                    : track.name
                  }
                  {isEditing && editError && <span className={styles.rowError}> {editError}</span>}
                  {!isEditing && rowErrors[track.id] && <span className={styles.rowError}> — {rowErrors[track.id]}</span>}
                </td>
                <td className={styles.countryCell}>
                  {track.country && <span className={`fi fi-${track.country.toLowerCase()}`} style={{ marginRight: '0.4rem' }} />}
                  <CountrySelect
                    value={track.country ?? ''}
                    onChange={v => updateCountry(track.id, v)}
                  />
                </td>
                <td>
                  <div className={styles.actions}>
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
