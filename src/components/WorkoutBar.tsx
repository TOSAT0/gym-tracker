import type { ReactNode } from 'react'

type Props = {
  time: ReactNode
  label: string
  text: string
  /** Parte di tempo che resta, da 0 a 1. */
  left: number
  action?: { label: string; icon: ReactNode; filled?: boolean; onClick: () => void }
  onOpen: () => void
}

/** Barra fissa con il tempo e la serie a cui tocca. */
export function WorkoutBar({ time, label, text, left, action, onOpen }: Props) {
  return (
    <section className="workout-bar" aria-label="Serie in corso">
      <div>
        <button type="button" className="workout-bar-main" onClick={onOpen}>
          <span className="workout-bar-time">{time}</span>
          <span>
            <span>{label}</span>
            <strong>{text}</strong>
          </span>
        </button>
        {action && (
          <button type="button" className={action.filled ? 'round filled' : 'round'} aria-label={action.label} onClick={action.onClick}>
            {action.icon}
          </button>
        )}
      </div>
      <div className="workout-bar-left">
        <div style={{ width: `${100 * Math.min(1, left)}%` }} />
      </div>
    </section>
  )
}
