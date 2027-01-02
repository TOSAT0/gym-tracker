import { useState } from 'react'
import { Navigate, useLocation, useParams } from 'react-router'
import { Button } from '../components/Button'
import { MuscleTotals } from '../components/MuscleTotals'
import { Screen } from '../components/Screen'
import { db } from '../data/db'
import type { Exercise, Machine, Plan, Weighing, Workout, WorkoutEntry } from '../data/types'
import { planItemOf, updatePlanLoads } from '../data/workouts'
import { useGoBack, useGoHome } from '../lib/navigation'
import { formatDecimal, formatDay } from '../lib/text'
import { useList } from '../lib/useData'
import { bodyLoadOf } from '../rules/body'
import { doneEntries, doneSets, durationMinutes, exerciseHistory, isFinished } from '../rules/history'
import { setsPerMuscle } from '../rules/muscleSets'
import { type Advice, adviseLoad, splitLoad } from '../rules/progression'

const REASONS: Record<Exclude<Advice['kind'], 'wait'>, string> = {
  up: 'Goal reached in every set',
  down: 'The first set was below the minimum twice in a row',
  used: 'It is the load you used',
}

type Row = { entry: WorkoutEntry; advice: Advice; machine?: Machine; otherPlans: string[] }

/** Advice that is still useful: the exercise is in the plan with the load of that time and has not been done since. */
function adviceRows(workout: Workout, workouts: Workout[], plans: Plan[], exercises: Exercise[], machines: Machine[], weighings: Weighing[]): Row[] {
  const plan = plans.find(({ id }) => id === workout.planId)
  return doneEntries(workout).flatMap((entry) => {
    const history = exerciseHistory(workouts, entry.exerciseId, entry.machineId)
    const item = planItemOf(plan, entry)
    if (!item || history.at(-1)?.workoutId !== workout.id) return []
    const machine = machines.find(({ id }) => id === entry.machineId)
    const exercise = exercises.find(({ id }) => id === entry.exerciseId)
    const advice = adviseLoad(entry, history.slice(0, -1), exercise, machine, bodyLoadOf(weighings, exercise)?.(workout.startedAt))
    if (!advice) return []
    const pending = advice.changes.filter(({ from }) => item.sets.some(({ load }) => load === from))
    if (pending.length === 0 && !(advice.next && item.sets.some(({ load }) => load === entry.sets[0]!.load))) return []
    const otherPlans = plans
      .filter((other) => other !== plan && other.items.some(({ exerciseId, sets }) => exerciseId === entry.exerciseId && sets.some(({ load }) => pending.some(({ from }) => from === load))))
      .map(({ name }) => name)
    return { entry, advice: { ...advice, changes: pending }, machine, otherPlans }
  })
}

const kg = (load: number) => `${formatDecimal(load)} kg`

function howTo(load: number, machine?: Machine): string {
  const split = splitLoad(load, machine)
  return split && split.extra > 0 && split.position > 0 ? `${formatDecimal(split.position)} on the stack plus ${formatDecimal(split.extra)} added` : ''
}

export function WorkoutSummary() {
  const { id } = useParams()
  const { state } = useLocation()
  const goHome = useGoHome()
  const goBack = useGoBack('/history')
  const workouts = useList(db.workouts)
  const plans = useList(db.plans)
  const exercises = useList(db.exercises)
  const machines = useList(db.machines)
  const weighings = useList(db.weighings)
  const [refused, setRefused] = useState<string[]>([])
  if (!workouts || !plans || !exercises || !machines || !weighings) return null
  const workout = workouts.find((candidate) => candidate.id === id && isFinished(candidate))
  if (!workout) return <Navigate to="/history" replace />

  const entries = doneEntries(workout)
  const totals = setsPerMuscle(entries)
  const rows = adviceRows(workout, workouts, plans, exercises, machines, weighings)
  const changing = rows.filter(({ advice }) => advice.changes.length > 0)
  const waiting = rows.filter(({ advice }) => advice.next)
  const leave = () => (state?.justFinished ? goHome() : goBack())

  async function confirm() {
    const accepted = changing.filter(({ entry }) => !refused.includes(entry.id))
    await updatePlanLoads(accepted.map(({ entry, advice }) => ({ exerciseId: entry.exerciseId, changes: advice.changes })))
    leave()
  }

  return (
    <Screen
      title={state?.justFinished ? 'Workout finished' : 'Summary'}
      subtitle={`${workout.name}, ${formatDay(workout.startedAt)}`}
      onBack={state?.justFinished ? undefined : () => goBack()}
      footer={<Button onClick={confirm}>{changing.length > 0 ? 'Save' : 'Done'}</Button>}
    >
      <dl className="totals">
        <Total value={durationMinutes(workout)} label={durationMinutes(workout) === 1 ? 'minute' : 'minutes'} />
        <Total value={entries.length} label={entries.length === 1 ? 'exercise' : 'exercises'} />
        <Total value={entries.flatMap(doneSets).length} label={entries.flatMap(doneSets).length === 1 ? 'set' : 'sets'} />
      </dl>
      {changing.length > 0 && (
        <section className="group">
          <h2>Loads for next time</h2>
          <p className="hint">The ticked ones change in the plan.</p>
          {changing.map(({ entry, advice, machine, otherPlans }) => (
            <label key={entry.id} className="check-line advice">
              <span>
                <strong>{entry.exerciseName}</strong>
                {advice.changes.map(({ from, to }) => (
                  <span key={from}>{from === 0 ? kg(to) : `From ${formatDecimal(from)} to ${kg(to)}`}</span>
                ))}
                {advice.changes.map(({ to }) => howTo(to, machine)).filter(Boolean).map((text) => (
                  <small key={text}>{text}</small>
                ))}
                <small>{advice.kind === 'wait' ? REASONS.used : REASONS[advice.kind]}</small>
                {otherPlans.length > 0 && <small>Also changes in {otherPlans.join(', ')}</small>}
              </span>
              <input
                type="checkbox"
                checked={!refused.includes(entry.id)}
                onChange={(event) => setRefused((all) => (event.target.checked ? all.filter((other) => other !== entry.id) : [...all, entry.id]))}
              />
            </label>
          ))}
        </section>
      )}
      {waiting.length > 0 && (
        <section className="group">
          <h2>Almost ready to go up</h2>
          {waiting.map(({ entry, advice: { next } }) => (
            <p key={entry.id} className="check-line advice">
              <span>
                <strong>{entry.exerciseName}</strong>
                <small>
                  The jump to {kg(next!.load)} is large: move up once you do {next!.reps} reps in every set
                </small>
              </span>
            </p>
          ))}
        </section>
      )}
      {totals.length > 0 && (
        <section className="group">
          <h2>Sets per muscle</h2>
          <MuscleTotals totals={totals} />
        </section>
      )}
    </Screen>
  )
}

function Total({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
