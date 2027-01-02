import { type ReactNode, useId, useState } from 'react'
import { Link } from 'react-router'
import type { Machine } from '../data/types'
import { NextIcon } from './icons'

type Props = {
  machine: Machine
  count: number
  /** Page of the machine. Without it, the whole row opens and closes the exercises. */
  to?: string
  /** List it belongs to: each one remembers its own open machines. */
  use?: string
  /** Always shows the exercises, for example during a search. */
  forceOpen: boolean
  children: ReactNode
}

/** Machine with its exercises, hidden until the arrow is tapped. The state lasts until the app is closed. */
export function MachineCard({ machine, count, to, use = to ? 'machine' : 'picker', forceOpen, children }: Props) {
  const key = `${use}-open-${machine.id}`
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
            <button {...toggleProps} className="expand" aria-label={`Exercises of ${machine.model}: ${count}`}>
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
