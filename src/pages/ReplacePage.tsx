import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { BodyFigure } from '../components/BodyFigure'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'
import type { Exercise, Machine, Workout } from '../data/types'
import { updateActive } from '../data/workouts'
import { exerciseDetail, isPlainCardio, placeName } from '../lib/labels'
import { useGoBack } from '../lib/navigation'
import { doneSummary, newItem } from '../lib/plans'
import { count, formatDecimal } from '../lib/text'
import { exerciseHistory } from '../rules/history'
import { alternatives, replaceEntry, replacement } from '../rules/replace'
import { doneCount, pendingSet } from '../rules/session'
import { ExercisePicker } from './ExercisePicker'

type Props = { workout: Workout; workouts: Workout[]; exercises: Exercise[]; machines: Machine[] }

export function ReplacePage({ workout, workouts, exercises, machines }: Props) {
  const { entryId } = useParams()
  const goBack = useGoBack('/workout')
  const [chosen, setChosen] = useState<Exercise | null>(null)
  const [replaced, setReplaced] = useState(false)
  const entry = workout.entries.find(({ id }) => id === entryId)
  if (replaced) return null
  if (!entry || pendingSet(entry) < 0) return <Navigate to="/workout" replace />

  const machineOf = ({ machineId }: { machineId: string | null }) => machines.find(({ id }) => id === machineId)
  const lastOf = ({ id, machineId }: Exercise) => exerciseHistory(workouts, id, machineId).at(-1)?.sets ?? []
  const current = exercises.find(({ id }) => id === entry.exerciseId)
  const { others, sameMachine } = alternatives(entry, workout, exercises)
  const build = (exercise: Exercise) => replacement(entry, exercise, newItem(exercise), lastOf(exercise))

  const list = (items: Exercise[]) => (
    <ul className="rows">
      {items.map((exercise) => {
        const last = lastOf(exercise)
        return (
          <li key={exercise.id}>
            <button type="button" className="row" onClick={() => setChosen(exercise)}>
              {!isPlainCardio(exercise) && <BodyFigure targets={exercise.muscles} width={62} />}
              <span className="row-text">
                <strong>{exercise.name}</strong>
                <span>{placeName(exercise, machineOf(exercise))}</span>
                <span>{exerciseDetail(exercise)}</span>
                <span className="change">{last.length > 0 ? `Last time ${doneSummary(build(exercise), last)}` : 'Never done'}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )

  function confirm(exercise: Exercise) {
    setReplaced(true)
    const next = build(exercise)
    void updateActive((active) => replaceEntry(active, entry!.id, next))
    goBack()
  }

  return (
    <>
      <ExercisePicker
        base="/workout"
        title={`Replace ${entry.exerciseName}`}
        subtitle={current && placeName(current, machineOf(entry))}
        machines={machines}
        exercises={exercises.filter(({ id }) => id !== entry.exerciseId)}
        chosen={workout.entries.map(({ exerciseId }) => exerciseId)}
        onPick={setChosen}
        suggestions={
          others.length + sameMachine.length > 0 && (
            <>
              {others.length > 0 && (
                <section className="group">
                  <h2>Most similar</h2>
                  <p className="hint">Sorted by muscles and activation. Those already planned for today are left out.</p>
                  {list(others)}
                </section>
              )}
              {sameMachine.length > 0 && (
                <section className="group">
                  <h2>On the same machine</h2>
                  {list(sameMachine)}
                </section>
              )}
            </>
          )
        }
      />
      {chosen && <ConfirmReplace {...{ workout, entry, exercise: chosen, next: build(chosen) }} place={placeName(chosen, machineOf(chosen))} known={lastOf(chosen).length > 0} onConfirm={() => confirm(chosen)} onCancel={() => setChosen(null)} />}
    </>
  )
}

type ConfirmProps = {
  workout: Workout
  entry: Workout['entries'][number]
  exercise: Exercise
  next: Workout['entries'][number]
  place: string
  /** It has been done at least once. */
  known: boolean
  onConfirm: () => void
  onCancel: () => void
}

function ConfirmReplace({ workout, entry, exercise, next, place, known, onConfirm, onCancel }: ConfirmProps) {
  const done = doneCount(entry.sets)
  const left = next.sets.length
  const load = next.sets[0]!.load
  const title = done === 0 ? `Replace ${entry.exerciseName}?` : left === 1 ? 'Replace the remaining set?' : `Replace the ${left} remaining sets?`
  const needsLoad = exercise.equipment === 'machine' || exercise.equipment === 'freeWeights'
  const how = load > 0 ? `, with ${formatDecimal(load)} kg like last time.` : !known && needsLoad ? '. It is the first time: you enter the weight.' : '.'
  return (
    <Sheet label={title} onClose={onCancel}>
      <h2>{title}</h2>
      <p>
        You will do {count(left, 'set', 'sets')} of {exercise.name}, {place}
        {how}
        {done > 0 && (done === 1 ? ' The set already done stays as it is.' : ` The ${done} sets already done stay as they are.`)}
        {workout.planId && ` The ${workout.name} plan does not change.`}
      </p>
      <Button onClick={onConfirm}>Replace</Button>
      <button type="button" className="text-button" onClick={onCancel}>
        Cancel
      </button>
    </Sheet>
  )
}
