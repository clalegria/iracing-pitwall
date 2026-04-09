import { useState } from 'react'
import type { ReactNode } from 'react'
import styles from './Collapsible.module.css'

// Lazy collapsible: children are not rendered until the section is first opened.
// Once opened, they stay mounted even when collapsed (avoids chart re-initialisation on re-open).
export function Collapsible({ title, defaultOpen = true, nested = false, id, children }: {
  title: ReactNode
  defaultOpen?: boolean
  nested?: boolean
  id?: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [everOpened, setEverOpened] = useState(defaultOpen)

  function toggle() {
    if (!open) setEverOpened(true)
    setOpen(o => !o)
  }

  return (
    <section id={id} className={nested ? styles.subsection : styles.section}>
      <h2 className={nested ? styles.subHeading : styles.sectionHeading}>
        <button
          className={styles.toggleBtn}
          onClick={toggle}
          aria-expanded={open}
        >
          <span className={styles.toggle} aria-hidden="true">{open ? '▼' : '▶'}</span>
          {title}
        </button>
      </h2>
      {everOpened && (
        <div style={{ display: open ? undefined : 'none' }}>
          {children}
        </div>
      )}
    </section>
  )
}
