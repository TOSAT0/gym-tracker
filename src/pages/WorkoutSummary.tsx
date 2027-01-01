import { useState } from 'react'
import { Navigate, useLocation, useParams } from 'react-router'
import { Button } from '../components/Button'
import { MuscleTotals } from '../components/MuscleTotals'
import { Screen } from '../components/Screen'
import { db } from '../data/db'
import type { Exercise, Machine, Plan, Workout, WorkoutEntry } from '../data/types'
import { planItemOf, updatePlanLoads } from '../data/workouts'
import { useGoBack, useGoHome } from '../lib/navigation'
import { formatDecimal, formatDay } from '../lib/text'
import { useList } from '../lib/useData'
import { doneEntries, doneSets, durationMinutes, exerciseHistory, isFinished } from '../rules/history'
import { setsPerMuscle } from '../rules/muscleSets'
import { type Advice, adviseLoad, splitLoad } from '../rules/progression'

const REASONS: Record<Exclude<Advice['kind'], 'wait'>, string> = {
  up: 'Obiettivo raggiunto in tutte le serie',
  down: 'Per due volte la prima serie è rimasta sotto il minimo',
  used: 'È il carico che hai usato',
}

type Row = { entry: WorkoutEntry; advice: Advice; machine?: Machine; otherPlans: string[] }

/** Consigli ancora utili: l'esercizio è nella scheda con il carico di allora e non è stato rifatto dopo. */
function adviceRows(workout: Workout, workouts: Workout[], plans: Plan[], exercises: Exercise[], machines: Machine[]): Row[] {
  const plan = plans.find(({ id }) => id === workout.planId)
  return doneEntries(workout).flatMap((entry) => {
    const history = exerciseHistory(workouts, entry.exerciseId, entry.machineId)
    const item = planItemOf(plan, entry)
    if (!item || history.at(-1)?.workoutId !== workout.id) return []
    const machine = machines.find(({ id }) => id === entry.machineId)
    const advice = adviseLoad(entry, history.slice(0, -1), exercises.find(({ id }) => id === entry.exerciseId), machine)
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
  return split && split.extra > 0 && split.position > 0 ? `${formatDecimal(split.position)} sul pacco pesi più ${formatDecimal(split.extra)} aggiunti` : ''
}

export function WorkoutSummary() {
  const { id } = useParams()
  const { state } = useLocation()
  const goHome = useGoHome()
  const goBack = useGoBack('/storico')
  const workouts = useList(db.workouts)
  const plans = useList(db.plans)
  const exercises = useList(db.exercises)
  const machines = useList(db.machines)
  const [refused, setRefused] = useState<string[]>([])
  if (!workouts || !plans || !exercises || !machines) return null
  const workout = workouts.find((candidate) => candidate.id === id && isFinished(candidate))
  if (!workout) return <Navigate to="/storico" replace />

  const entries = doneEntries(workout)
  const totals = setsPerMuscle(entries)
  const rows = adviceRows(workout, workouts, plans, exercises, machines)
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
      title={state?.justFinished ? 'Allenamento finito' : 'Riepilogo'}
      subtitle={`${workout.name}, ${formatDay(workout.startedAt).toLowerCase()}`}
      onBack={state?.justFinished ? undefined : () => goBack()}
      footer={<Button onClick={confirm}>{changing.length > 0 ? 'Salva' : 'Fatto'}</Button>}
    >
      <dl className="totals">
        <Total value={durationMinutes(workout)} label={durationMinutes(workout) === 1 ? 'minuto' : 'minuti'} />
        <Total value={entries.length} label={entries.length === 1 ? 'esercizio' : 'esercizi'} />
        <Total value={entries.flatMap(doneSets).length} label="serie" />
      </dl>
      {changing.length > 0 && (
        <section className="group">
          <h2>Carichi per la prossima volta</h2>
          <p className="hint">Quelli con la spunta cambiano nella scheda.</p>
          {changing.map(({ entry, advice, machine, otherPlans }) => (
            <label key={entry.id} className="check-line advice">
              <span>
                <strong>{entry.exerciseName}</strong>
                {advice.changes.map(({ from, to }) => (
                  <span key={from}>{from === 0 ? kg(to) : `Da ${formatDecimal(from)} a ${kg(to)}`}</span>
                ))}
                {advice.changes.map(({ to }) => howTo(to, machine)).filter(Boolean).map((text) => (
                  <small key={text}>{text}</small>
                ))}
                <small>{advice.kind === 'wait' ? REASONS.used : REASONS[advice.kind]}</small>
                {otherPlans.length > 0 && <small>Cambia anche in {otherPlans.join(', ')}</small>}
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
          <h2>Quasi pronti a salire</h2>
          {waiting.map(({ entry, advice: { next } }) => (
            <p key={entry.id} className="check-line advice">
              <span>
                <strong>{entry.exerciseName}</strong>
                <small>
                  Il salto a {kg(next!.load)} è grande: passaci quando fai {next!.reps} ripetizioni in tutte le serie
                </small>
              </span>
            </p>
          ))}
        </section>
      )}
      {totals.length > 0 && (
        <section className="group">
          <h2>Serie per muscolo</h2>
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
