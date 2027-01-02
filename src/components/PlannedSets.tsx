import type { Exercise, Mode, PlannedSet } from '../data/types'
import { orderedRange } from '../lib/plans'
import { CloseIcon, PlusIcon } from './icons'
import { NumberBox } from './NumberBox'
import { TimeStepper } from './Stepper'

type Props = { mode: Mode; range: boolean; sets: PlannedSet[]; exercise: Exercise; onChange: (sets: PlannedSet[]) => void }

/** Sets of a plan. Tap a value to type it. */
export function PlannedSets({ mode, range, sets, exercise, onChange }: Props) {
  const withLoad = exercise.equipment !== 'cardio'
  const first = sets[0]!
  const allEqual = sets.every(({ target, targetMax, load }) => target === first.target && targetMax === first.targetMax && load === first.load)
  return (
    <div>
      <div className="group-head">
        <h2>Sets</h2>
        <button type="button" disabled={allEqual} onClick={() => onChange(sets.map(() => ({ ...first })))}>
          Copy the first to all
        </button>
      </div>
      <ul className="sets">
        {sets.map((set, index) => {
          const number = index + 1
          const replace = (part: Partial<PlannedSet>) => onChange(sets.with(index, { ...set, ...part }))
          return (
            <li key={index} className="set set-row planned">
              <span className="set-number">{number}</span>
              <div className="planned-values">
                {mode === 'time' ? (
                  <TimeStepper label={`Duration of set ${number}`} min={5} value={set.target} onChange={(target) => replace({ target })} />
                ) : range ? (
                  <>
                    <NumberBox
                      label={`Minimum of set ${number}`}
                      integer
                      min={1}
                      value={set.target}
                      onChange={(target) => replace({ target })}
                      onDone={() => replace(orderedRange(set, 'min'))}
                    />
                    <span className="dash">-</span>
                    <NumberBox
                      label={`Maximum of set ${number}`}
                      integer
                      min={2}
                      value={set.targetMax ?? set.target}
                      onChange={(targetMax) => replace({ targetMax })}
                      onDone={() => replace(orderedRange(set, 'max'))}
                    />
                  </>
                ) : (
                  <NumberBox label={`Goal of set ${number}`} integer min={1} value={set.target} onChange={(target) => replace({ target })} />
                )}
                {withLoad && (
                  <>
                    <span>x</span>
                    <NumberBox label={`Load of set ${number}`} min={0} value={set.load} onChange={(load) => replace({ load })} />
                    <span>kg</span>
                  </>
                )}
              </div>
              <button type="button" className="remove-set" aria-label={`Remove set ${number}`} disabled={sets.length === 1} onClick={() => onChange(sets.toSpliced(index, 1))}>
                <CloseIcon />
              </button>
            </li>
          )
        })}
        <li>
          <button type="button" className="add-set" onClick={() => onChange([...sets, { ...sets.at(-1)! }])}>
            <span>Add a set</span>
            <PlusIcon />
          </button>
        </li>
      </ul>
    </div>
  )
}
