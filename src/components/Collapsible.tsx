import { type ReactNode, useId, useState } from 'react'
import { NextIcon } from './icons'

type Props = {
  title: string
  count: number
  /** Key used to remember whether the section is closed. */
  storageKey: string
  /** Stays open and cannot be closed, for example during a search. */
  forceOpen?: boolean
  children: ReactNode
}

export function Collapsible({ title, count, storageKey, forceOpen = false, children }: Props) {
  const key = `section-closed-${storageKey}`
  const [closed, setClosed] = useState(() => localStorage.getItem(key) !== null)
  const id = useId()
  const open = forceOpen || !closed

  function toggle() {
    if (closed) localStorage.removeItem(key)
    else localStorage.setItem(key, '1')
    setClosed(!closed)
  }

  return (
    <section className="group">
      <h2>
        <button type="button" className="section-toggle" aria-expanded={open} aria-controls={id} disabled={forceOpen} onClick={toggle}>
          <span>{title}</span>
          <span className="section-count">{count}</span>
          {!forceOpen && <NextIcon />}
        </button>
      </h2>
      <div id={id} hidden={!open}>
        {children}
      </div>
    </section>
  )
}
