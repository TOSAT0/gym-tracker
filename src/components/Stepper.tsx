import { type ReactNode, useState } from 'react'
import { formatClock, formatDecimal } from '../lib/text'
import { timeStep } from '../lib/plans'

type FrameProps = { label: string; canDecrease: boolean; onDecrease: () => void; onIncrease: () => void; children: ReactNode }

function Stepper({ label, canDecrease, onDecrease, onIncrease, children }: FrameProps) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label={`Diminuisci ${label}`} disabled={!canDecrease} onClick={onDecrease}>
        −
      </button>
      {children}
      <button type="button" aria-label={`Aumenta ${label}`} onClick={onIncrease}>
        +
      </button>
    </div>
  )
}

type NumberProps = {
  label: string
  value: number
  min: number
  integer?: boolean
  /** Valore successivo o precedente. Se manca, cambia di uno. */
  next?: (value: number, direction: 1 | -1) => number
  onChange: (value: number) => void
}

const byOne = (value: number, direction: 1 | -1) => value + direction

/** Numero da cambiare con i pulsanti o da scrivere. */
export function NumberStepper({ label, value, min, integer = false, next = byOne, onChange }: NumberProps) {
  const [text, setText] = useState<string | null>(null)
  const move = (direction: 1 | -1) => {
    setText(null)
    onChange(Math.max(min, next(value, direction)))
  }

  function write(typed: string) {
    setText(typed)
    const number = Number(typed.trim().replace(',', '.'))
    if (typed.trim() === '' || !Number.isFinite(number) || number < min || (integer && !Number.isInteger(number))) return
    onChange(number)
  }

  return (
    <Stepper label={label} canDecrease={value > min} onDecrease={() => move(-1)} onIncrease={() => move(1)}>
      <input
        aria-label={label}
        inputMode={integer ? 'numeric' : 'decimal'}
        autoComplete="off"
        maxLength={6}
        value={text ?? formatDecimal(value)}
        onFocus={(event) => event.target.select()}
        onChange={(event) => write(event.target.value)}
        onBlur={() => setText(null)}
      />
    </Stepper>
  )
}

type TimeProps = { label: string; value: number; min: number; step?: number; onChange: (value: number) => void }

export function TimeStepper({ label, value, min, step, onChange }: TimeProps) {
  return (
    <Stepper
      label={label}
      canDecrease={value > min}
      onDecrease={() => onChange(Math.max(min, value - (step ?? timeStep(value - 1))))}
      onIncrease={() => onChange(value + (step ?? timeStep(value)))}
    >
      <output>{formatClock(value)}</output>
    </Stepper>
  )
}
