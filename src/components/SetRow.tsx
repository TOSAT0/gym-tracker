import type { ReactNode } from 'react'
import type { Exercise, LoggedSet, Machine, WorkoutEntry } from '../data/types'
import { formatReps, setText } from '../lib/plans'
import { nextLoad } from '../rules/loads'
import type { Result } from '../rules/session'
import { CheckIcon, PlayIcon } from './icons'
import { NumberStepper, TimeStepper } from './Stepper'

type Props = {
  number: number
  entry: WorkoutEntry
  exercise?: Exercise
  machine?: Machine
  set: LoggedSet
  /** Valori che verranno registrati, o già registrati. */
  value: Result
  /** È la prossima da fare e non c'è una pausa in corso. */
  current: boolean
  focused: boolean
  open: boolean
  /** La serie a tempo è finita e mancano le ripetizioni. */
  waitingReps: boolean
  /** Testo sotto i numeri, al posto di quello della serie. */
  hint?: string
  disabled: boolean
  /** Le serie si segnano in ordine, e si riapre solo l'ultima fatta. */
  checkable: boolean
  onToggleEditor: () => void
  onChange: (value: Result) => void
  onCheck: () => void
  children?: ReactNode
}

export function SetRow({ number, entry, exercise, machine, set, value, current, focused, open, waitingReps, hint, disabled, checkable, onToggleEditor, onChange, onCheck, children }: Props) {
  const done = set.result !== null
  const isTime = entry.mode === 'time'
  const starts = isTime && !done && !waitingReps
  const bodyweight = exercise?.equipment === 'bodyweight'
  const hasLoad = exercise?.equipment !== 'cardio' && (!isTime || !bodyweight || value.load > 0)
  const side = exercise?.oneSide ? ' per lato' : ''
  const shown = done || current ? { ...set, result: value } : { ...set, load: value.load }
  const text = setText(entry, shown, true)

  let note = hint ?? ''
  if (waitingReps) note = 'Quante ripetizioni hai fatto?'
  else if (!done && current && hasLoad && !bodyweight && value.load === 0) note = 'Tocca per inserire il peso'
  else if (!done && current && !isTime && set.targetMax !== undefined) note = `obiettivo ${formatReps(set)}`

  return (
    <li className={focused ? 'set current' : 'set'} aria-current={focused ? 'step' : undefined}>
      <div className="set-row">
        <span className="set-number">{number}</span>
        <button type="button" className="set-values" aria-expanded={open} aria-label={`Cambia serie ${number}, ${text}`} disabled={disabled} onClick={onToggleEditor}>
          <strong>{text}</strong>
          {note && <span>{note}</span>}
        </button>
        <button
          type="button"
          className={done ? 'set-check done' : 'set-check'}
          aria-label={starts ? `Avvia serie ${number}` : `Serie ${number} fatta`}
          aria-pressed={starts ? undefined : done}
          disabled={disabled || !checkable}
          onClick={onCheck}
        >
          {starts ? <PlayIcon /> : (done || current) && <CheckIcon />}
        </button>
      </div>
      {open && !disabled && (
        <div className="set-editor">
          {isTime && !waitingReps && (
            <Value caption={`durata${side}`}>
              <TimeStepper label="Durata" min={5} value={value.seconds ?? set.target} onChange={(seconds) => onChange({ ...value, seconds })} />
            </Value>
          )}
          {(!isTime || waitingReps || (done && entry.askReps)) && (
            <Value caption={`ripetizioni${side}`}>
              <NumberStepper label="Ripetizioni" integer min={isTime ? 0 : 1} value={value.reps ?? 0} onChange={(reps) => onChange({ ...value, reps })} />
            </Value>
          )}
          {hasLoad && (
            <Value caption={bodyweight ? 'kg di zavorra' : `kg${side}`}>
              <NumberStepper label="Carico" min={0} next={(load, direction) => nextLoad(load, direction, exercise, machine)} value={value.load} onChange={(load) => onChange({ ...value, load })} />
            </Value>
          )}
          {children}
        </div>
      )}
    </li>
  )
}

function Value({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="set-value">
      {children}
      <span>{caption}</span>
    </div>
  )
}
