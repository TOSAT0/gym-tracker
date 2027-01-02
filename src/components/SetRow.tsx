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
  /** Values that will be logged, or already logged. */
  value: Result
  /** It is the next one to do and no rest is running. */
  current: boolean
  focused: boolean
  open: boolean
  /** The timed set is over and its reps are missing. */
  waitingReps: boolean
  /** Text below the numbers, instead of the set's own. */
  hint?: string
  disabled: boolean
  /** Sets are ticked in order, and only the last one done can be reopened. */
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
  const side = exercise?.oneSide ? ' per side' : ''
  const shown = done || current ? { ...set, result: value } : { ...set, load: value.load }
  const text = setText(entry, shown, true)

  let note = hint ?? ''
  if (waitingReps) note = 'How many reps did you do?'
  else if (!done && current && hasLoad && !bodyweight && value.load === 0) note = 'Tap to enter the weight'
  else if (!done && current && !isTime && set.targetMax !== undefined) note = `goal ${formatReps(set)}`

  return (
    <li className={focused ? 'set current' : 'set'} aria-current={focused ? 'step' : undefined}>
      <div className="set-row">
        <span className="set-number">{number}</span>
        <button type="button" className="set-values" aria-expanded={open} aria-label={`Change set ${number}, ${text}`} disabled={disabled} onClick={onToggleEditor}>
          <strong>{text}</strong>
          {note && <span>{note}</span>}
        </button>
        <button
          type="button"
          className={done ? 'set-check done' : 'set-check'}
          aria-label={starts ? `Start set ${number}` : `Set ${number} done`}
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
            <Value caption={`time${side}`}>
              <TimeStepper label="Duration" min={5} value={value.seconds ?? set.target} onChange={(seconds) => onChange({ ...value, seconds })} />
            </Value>
          )}
          {(!isTime || waitingReps || (done && entry.askReps)) && (
            <Value caption={`reps${side}`}>
              <NumberStepper label="Reps" integer min={isTime ? 0 : 1} value={value.reps ?? 0} onChange={(reps) => onChange({ ...value, reps })} />
            </Value>
          )}
          {hasLoad && (
            <Value caption={bodyweight ? 'kg added' : `kg${side}`}>
              <NumberStepper label="Load" min={0} next={(load, direction) => nextLoad(load, direction, exercise, machine)} value={value.load} onChange={(load) => onChange({ ...value, load })} />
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
