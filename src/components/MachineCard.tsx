import { type ReactNode, useId, useState } from 'react'
import { Link } from 'react-router'
import type { Machine } from '../data/types'
import { NextIcon } from './icons'

type Props = {
  machine: Machine
  count: number
  /** Pagina del macchinario. Se manca, tutta la riga apre e chiude gli esercizi. */
  to?: string
  /** Mostra sempre gli esercizi, per esempio durante una ricerca. */
  forceOpen: boolean
  children: ReactNode
}

/** Macchinario con i suoi esercizi, chiusi finché non si tocca la freccia. Lo stato vale fino alla chiusura dell'app. */
export function MachineCard({ machine, count, to, forceOpen, children }: Props) {
  const key = `${to ? 'macchina' : 'scelta'}-aperta-${machine.id}`
  const [opened, setOpened] = useState(() => sessionStorage.getItem(key) !== null)
  const id = useId()
  const open = forceOpen || opened
  const expandable = count > 0 && !forceOpen

  function toggle() {
    if (opened) sessionStorage.removeItem(key)
    else sessionStorage.setItem(key, '1')
    setOpened(!opened)
  }

  const name = (
    <span className="row-text">
      <strong>{machine.model}</strong>
      <span>{[machine.brand, machine.line].filter(Boolean).join(' ')}</span>
    </span>
  )
  const arrow = (
    <>
      <span className="section-count">{count}</span>
      <NextIcon />
    </>
  )
  const toggleProps = { type: 'button', 'aria-expanded': open, 'aria-controls': id, onClick: toggle } as const

  return (
    <>
      {to ? (
        <div className="machine-row">
          <Link className="row" to={to}>
            {name}
          </Link>
          {expandable && (
            <button {...toggleProps} className="expand" aria-label={`Esercizi di ${machine.model}: ${count}`}>
              {arrow}
            </button>
          )}
        </div>
      ) : (
        <button {...toggleProps} className="row expand-row" disabled={!expandable}>
          {name}
          {expandable && arrow}
        </button>
      )}
      <div id={id} className="machine-exercises" hidden={!open}>
        {children}
      </div>
    </>
  )
}
