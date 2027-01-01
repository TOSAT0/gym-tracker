import type { Exercise, Mode, PlannedSet } from '../data/types'
import { orderedRange } from '../lib/plans'
import { CloseIcon, PlusIcon } from './icons'
import { NumberBox } from './NumberBox'
import { TimeStepper } from './Stepper'

type Props = { mode: Mode; range: boolean; sets: PlannedSet[]; exercise: Exercise; onChange: (sets: PlannedSet[]) => void }

/** Serie di una scheda. I valori si toccano e si scrivono. */
export function PlannedSets({ mode, range, sets, exercise, onChange }: Props) {
  const withLoad = exercise.equipment !== 'cardio'
  const first = sets[0]!
  const allEqual = sets.every(({ target, targetMax, load }) => target === first.target && targetMax === first.targetMax && load === first.load)
  return (
    <div>
      <div className="group-head">
        <h2>Serie</h2>
        <button type="button" disabled={allEqual} onClick={() => onChange(sets.map(() => ({ ...first })))}>
          Copia la prima su tutte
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
                  <TimeStepper label={`Durata serie ${number}`} min={5} value={set.target} onChange={(target) => replace({ target })} />
                ) : range ? (
                  <>
                    <NumberBox
                      label={`Minimo serie ${number}`}
                      integer
                      min={1}
                      value={set.target}
                      onChange={(target) => replace({ target })}
                      onDone={() => replace(orderedRange(set, 'min'))}
                    />
                    <span className="dash">-</span>
                    <NumberBox
                      label={`Massimo serie ${number}`}
                      integer
                      min={2}
                      value={set.targetMax ?? set.target}
                      onChange={(targetMax) => replace({ targetMax })}
                      onDone={() => replace(orderedRange(set, 'max'))}
                    />
                  </>
                ) : (
                  <NumberBox label={`Obiettivo serie ${number}`} integer min={1} value={set.target} onChange={(target) => replace({ target })} />
                )}
                {withLoad && (
                  <>
                    <span>x</span>
                    <NumberBox label={`Carico serie ${number}`} min={0} value={set.load} onChange={(load) => replace({ load })} />
                    <span>kg</span>
                  </>
                )}
              </div>
              <button type="button" className="remove-set" aria-label={`Togli serie ${number}`} disabled={sets.length === 1} onClick={() => onChange(sets.toSpliced(index, 1))}>
                <CloseIcon />
              </button>
            </li>
          )
        })}
        <li>
          <button type="button" className="add-set" onClick={() => onChange([...sets, { ...sets.at(-1)! }])}>
            <span>Aggiungi una serie</span>
            <PlusIcon />
          </button>
        </li>
      </ul>
    </div>
  )
}
