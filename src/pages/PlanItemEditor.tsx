import { useRef, useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { Button } from '../components/Button'
import { Choice } from '../components/Choice'
import { Screen } from '../components/Screen'
import { PlannedSets } from '../components/PlannedSets'
import { NumberStepper, TimeStepper } from '../components/Stepper'
import type { Exercise, Machine, Mode, PlanItem, PlannedSet } from '../data/types'
import { exerciseSummary } from '../lib/labels'
import { useGoBack } from '../lib/navigation'
import { DEFAULT_TARGET, withRange } from '../lib/plans'
import { formatDecimal } from '../lib/text'
import { canWarmUp, MAX_WARMUP, WARMUP_REPS, warmupSets } from '../rules/warmup'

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
  /** Values of the other mode, to get them back when returning to it. */
  const otherTargets = useRef<Pick<PlannedSet, 'target' | 'targetMax'>[]>([])
  /** Sets with their range, to get it back when it is turned off and on. */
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

  const warmup = item.warmup ?? 0

  function changeWarmup(count: number) {
    const next: PlanItem = { ...item!, warmup: count }
    if (count === 0) delete next.warmup
    onChange(index, next)
  }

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
          Done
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
            label="How it is measured"
            value={mode}
            onChange={changeMode}
            options={[
              { value: 'reps', label: 'Reps' },
              { value: 'time', label: 'Time' },
            ]}
          />
        )}
        {mode === 'reps' && (
          <label className="check-line">
            <span>
              Range
              <small>{range ? 'The goal is the top of the range in every set' : 'The number is the goal for every set'}</small>
            </span>
            <input type="checkbox" checked={range} onChange={(event) => changeRange(event.target.checked)} />
          </label>
        )}
        {canWarmUp(exercise, mode) && (
          <section className="group">
            <h2>Warm-up</h2>
            <div className="rest-line">
              <span>
                Warm-up sets
                <small>They do not count in the history</small>
              </span>
              <NumberStepper label="Warm-up sets" integer min={0} max={MAX_WARMUP} value={warmup} onChange={changeWarmup} />
            </div>
            {warmup > 0 && (
              <ul className="warmup-list">
                {warmupSets(warmup, sets[0]!.load, exercise, machine).map(({ share, load }) => (
                  <li key={share}>
                    <strong>{load > 0 ? `${WARMUP_REPS} x ${formatDecimal(load)} kg` : `${WARMUP_REPS} reps`}</strong>
                    {share * 100}% of the weight
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        <section className="group">
          <PlannedSets {...{ mode, range, sets, exercise }} onChange={(changed) => change({ sets: changed })} />
        </section>
        {mode === 'time' && !onlyTime && (
          <label className="check-line">
            <span>
              Log the reps too
              <small>When the time is up you enter how many you did, for example push-ups in 45 seconds</small>
            </span>
            <input type="checkbox" checked={item.askReps} onChange={(event) => change({ askReps: event.target.checked })} />
          </label>
        )}
        <section className="group">
          <h2>Rests</h2>
          <div className="rest-line">
            <span>Between sets</span>
            <TimeStepper label="Rest between sets" min={0} step={15} value={item.restBetweenSets} onChange={(restBetweenSets) => change({ restBetweenSets })} />
          </div>
          <div className="rest-line">
            <span>After the exercise</span>
            <TimeStepper label="Rest after the exercise" min={0} step={15} value={item.restAfter} onChange={(restAfter) => change({ restAfter })} />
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
          Remove from the plan
        </button>
      </form>
    </Screen>
  )
}
