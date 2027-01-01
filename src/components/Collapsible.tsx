import { type ReactNode, useId, useState } from 'react'
import { NextIcon } from './icons'

type Props = {
  title: string
  count: number
  /** Chiave con cui si ricorda se la sezione è chiusa. */
  storageKey: string
  /** Resta aperta e non si può chiudere, per esempio durante una ricerca. */
  forceOpen?: boolean
  children: ReactNode
}

export function Collapsible({ title, count, storageKey, forceOpen = false, children }: Props) {
  const key = `sezione-chiusa-${storageKey}`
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
