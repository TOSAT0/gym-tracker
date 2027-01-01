import { useRef, useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { Button } from '../components/Button'
import { Choice } from '../components/Choice'
import { Screen } from '../components/Screen'
import { PlannedSets } from '../components/PlannedSets'
import { TimeStepper } from '../components/Stepper'
import type { Exercise, Machine, Mode, PlanItem, PlannedSet } from '../data/types'
import { exerciseSummary } from '../lib/labels'
import { useGoBack } from '../lib/navigation'
import { DEFAULT_TARGET, withRange } from '../lib/plans'

type Props = {
  base: string
  items: PlanItem[]
  exerciseOf: (item: PlanItem) => Exercise | undefined
  machineOf: (exercise: Exercise) => Machine | undefined
  onChange: (index: number, item: PlanItem) => void
  onRemove: (index: number) => void
}

export function PlanItemEditor({ base, items, exerciseOf, machineOf, onChange, onRemove }: Props) {
  const index = Number(useParams().index)
  const goBack = useGoBack(base)
  /** Valori dell'altra modalità, per ritrovarli se si torna indietro. */
  const otherTargets = useRef<Pick<PlannedSet, 'target' | 'targetMax'>[]>([])
  /** Serie con l'intervallo, per ritrovarlo se si toglie e si rimette. */
  const ranges = useRef<PlannedSet[]>([])
  const [removed, setRemoved] = useState(false)
  const item = items[index]
  const exercise = item && exerciseOf(item)
  if (removed) return null
  if (!exercise) return <Navigate to={base} replace />

  const machine = machineOf(exercise)
  const onlyTime = exercise.equipment === 'cardio' || exercise.timeOnly
  const { mode, sets } = item
  const range = mode === 'reps' && sets.some(({ targetMax }) => targetMax !== undefined)
  const change = (part: Partial<PlanItem>) => onChange(index, { ...item, ...part })

  function changeMode(next: Mode) {
    if (next === mode) return
    const targets = otherTargets.current
    otherTargets.current = sets.map(({ target, targetMax }) => (targetMax === undefined ? { target } : { target, targetMax }))
    change({ mode: next, sets: sets.map(({ load }, i) => ({ load, ...(targets[i] ?? DEFAULT_TARGET[next]) })) })
  }

  function changeRange(next: boolean) {
    if (!next) ranges.current = sets
    change({
      sets: withRange(sets, next).map((set, i) => {
        const before = ranges.current[i]
        return next && before?.targetMax && before.targetMax === sets[i]!.target ? { ...set, target: before.target, targetMax: before.targetMax } : set
      }),
    })
  }

  return (
    <Screen
      title={exercise.name}
      subtitle={exerciseSummary(exercise, machine)}
      onBack={() => goBack()}
      footer={
        <Button type="submit" form="plan-item-form">
          Fatto
        </Button>
      }
    >
      <form
        id="plan-item-form"
        className="form"
        onSubmit={(event) => {
          event.preventDefault()
          goBack()
        }}
      >
        {!onlyTime && (
          <Choice<Mode>
            variant="tabs"
            label="Come si misura"
            value={mode}
            onChange={changeMode}
            options={[
              { value: 'reps', label: 'Ripetizioni' },
              { value: 'time', label: 'Tempo' },
            ]}
          />
        )}
        {mode === 'reps' && (
          <label className="check-line">
            <span>
              Intervallo
              <small>{range ? 'L’obiettivo è il massimo in tutte le serie' : 'Il numero è l’obiettivo da fare in tutte le serie'}</small>
            </span>
            <input type="checkbox" checked={range} onChange={(event) => changeRange(event.target.checked)} />
          </label>
        )}
        <section className="group">
          <PlannedSets {...{ mode, range, sets, exercise }} onChange={(changed) => change({ sets: changed })} />
        </section>
        {mode === 'time' && !onlyTime && (
          <label className="check-line">
            <span>
              Segna anche le ripetizioni
              <small>Finito il tempo scrivi quante ne hai fatte, per esempio i piegamenti in 45 secondi</small>
            </span>
            <input type="checkbox" checked={item.askReps} onChange={(event) => change({ askReps: event.target.checked })} />
          </label>
        )}
        <section className="group">
          <h2>Pause</h2>
          <div className="rest-line">
            <span>Tra le serie</span>
            <TimeStepper label="Pausa tra le serie" min={0} step={15} value={item.restBetweenSets} onChange={(restBetweenSets) => change({ restBetweenSets })} />
          </div>
          <div className="rest-line">
            <span>Dopo l’esercizio</span>
            <TimeStepper label="Pausa dopo l’esercizio" min={0} step={15} value={item.restAfter} onChange={(restAfter) => change({ restAfter })} />
          </div>
        </section>
        <button
          type="button"
          className="text-button"
          onClick={() => {
            setRemoved(true)
            onRemove(index)
            goBack()
          }}
        >
          Togli dalla scheda
        </button>
      </form>
    </Screen>
  )
}
