import { Link, useSearchParams } from 'react-router'
import { Choice } from '../components/Choice'
import { EmptyState } from '../components/EmptyState'
import { NextIcon, SettingsIcon } from '../components/icons'
import { MuscleTotals } from '../components/MuscleTotals'
import { PeriodChoice, usePeriod } from '../components/PeriodChoice'
import { Screen } from '../components/Screen'
import { db } from '../data/db'
import type { Exercise, Machine, Workout } from '../data/types'
import { placeName } from '../lib/labels'
import { trendPath } from '../lib/navigation'
import { formatBest } from '../lib/plans'
import { byName, count, formatDate } from '../lib/text'
import { useList } from '../lib/useData'
import { bestOf, doneEntries, durationMinutes, exerciseHistory, finishedWorkouts, measureOf, trainedExercises } from '../rules/history'
import { inPeriod, type Period, weeklySets, weeksIn } from '../rules/periods'

type View = 'allenamenti' | 'carichi' | 'muscoli'

const VIEWS: { value: View; label: string }[] = [
  { value: 'allenamenti', label: 'Allenamenti' },
  { value: 'carichi', label: 'Carichi' },
  { value: 'muscoli', label: 'Muscoli' },
]

export function History() {
  const [params, setParams] = useSearchParams()
  const [period, setPeriod] = usePeriod()
  const all = useList(db.workouts)
  const exercises = useList(db.exercises)
  const machines = useList(db.machines)
  if (!all || !exercises || !machines) return null
  const workouts = finishedWorkouts(all)
  const view = VIEWS.find(({ value }) => value === params.get('vista'))?.value ?? 'allenamenti'
  const show = (next: Record<string, string>) => setParams(next, { replace: true })

  return (
    <Screen
      title="Storico"
      page={view}
      action={
        view === 'carichi' && (
          <Link className="icon-button" to="/storico/grafico" aria-label="Scegli il grafico">
            <SettingsIcon />
          </Link>
        )
      }
    >
      <Choice variant="tabs" label="Cosa vedere" options={VIEWS} value={view} onChange={(vista) => show({ vista })} />
      {workouts.length === 0 ? (
        <EmptyState title="Nessun allenamento" text="Qui compariranno gli allenamenti svolti, i carichi usati e le serie per muscolo." />
      ) : view === 'allenamenti' ? (
        <WorkoutsByMonth workouts={workouts} />
      ) : view === 'carichi' ? (
        <Loads {...{ workouts, exercises, machines }} />
      ) : (
        <>
          <PeriodChoice value={period} onChange={setPeriod} />
          <Muscles {...{ workouts, period }} />
        </>
      )}
    </Screen>
  )
}

function WorkoutsByMonth({ workouts }: { workouts: Workout[] }) {
  const months: { title: string; workouts: Workout[] }[] = []
  for (const workout of workouts) {
    const text = new Date(workout.startedAt).toLocaleDateString('it', { month: 'long', year: 'numeric' })
    const title = text.charAt(0).toUpperCase() + text.slice(1)
    if (months.at(-1)?.title === title) months.at(-1)!.workouts.push(workout)
    else months.push({ title, workouts: [workout] })
  }
  return months.map(({ title, workouts: done }) => (
    <section key={title} className="group">
      <h2>{title}</h2>
      <ul className="rows">
        {done.map((workout) => {
          const date = new Date(workout.startedAt)
          return (
            <li key={workout.id}>
              <Link className="row" to={`/storico/${workout.id}`}>
                <span className="day">
                  <strong>{date.getDate()}</strong>
                  {date.toLocaleDateString('it', { weekday: 'short' })}
                </span>
                <span className="row-text">
                  <strong>{workout.name}</strong>
                  <span>
                    {count(doneEntries(workout).length, 'esercizio', 'esercizi')}, {durationMinutes(workout)} min
                  </span>
                </span>
                <NextIcon />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  ))
}

function Loads({ workouts, exercises, machines }: { workouts: Workout[]; exercises: Exercise[]; machines: Machine[] }) {
  return (
    <ul className="rows">
      {trainedExercises(workouts)
        .toSorted(byName(({ name }) => name))
        .map(({ exerciseId, machineId, name, lastAt }) => {
          const points = exerciseHistory(workouts, exerciseId, machineId)
          const exercise = exercises.find(({ id }) => id === exerciseId)
          const measure = measureOf(points)
          return (
            <li key={`${exerciseId}/${machineId}`}>
              <Link className="row" to={trendPath(exerciseId, machineId)}>
                <span className="row-text">
                  <strong>{name}</strong>
                  {exercise && <span>{placeName(exercise, machines.find(({ id }) => id === machineId))}</span>}
                  <span>{formatDate(lastAt)}</span>
                </span>
                <span className="best">{formatBest(bestOf(points.at(-1)!, measure), measure)}</span>
                <NextIcon />
              </Link>
            </li>
          )
        })}
    </ul>
  )
}

function Muscles({ workouts, period }: { workouts: Workout[]; period: Period }) {
  const now = Date.now()
  const recent = inPeriod(workouts, period, now)
  const totals = weeklySets(recent, weeksIn(workouts, period, now))
  if (totals.length === 0) return <EmptyState title="Nessuna serie" text="In questo periodo non ci sono serie per i muscoli." />
  return (
    <section className="group">
      <h2>{period === 7 ? 'Serie per muscolo' : 'Serie a settimana, in media'}</h2>
      <p className="hint">{count(recent.length, 'allenamento', 'allenamenti')} in questo periodo. Tocca un muscolo per i dettagli.</p>
      <MuscleTotals totals={totals} linkTo={(muscle) => `/storico/muscoli/${muscle}?giorni=${period}`} showMissing />
    </section>
  )
}
