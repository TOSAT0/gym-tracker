import { Link, useSearchParams } from 'react-router'
import { Choice } from '../components/Choice'
import { EmptyState } from '../components/EmptyState'
import { NextIcon, SettingsIcon } from '../components/icons'
import { LoadsList } from '../components/LoadsList'
import { GoalOverview, ShareOverview } from '../components/MuscleOverview'
import { PeriodChoice, usePeriod } from '../components/PeriodChoice'
import { Screen } from '../components/Screen'
import { db } from '../data/db'
import type { MuscleId } from '../data/muscles'
import type { MuscleGoal, Workout } from '../data/types'
import { count, LOCALE } from '../lib/text'
import { useList } from '../lib/useData'
import { doneEntries, durationMinutes, finishedWorkouts } from '../rules/history'
import { goalsFrom } from '../rules/goals'
import { inPeriod, type Period, weeklySets, weeksIn } from '../rules/periods'

type View = 'workouts' | 'loads' | 'muscles'

const VIEWS: { value: View; label: string }[] = [
  { value: 'workouts', label: 'Workouts' },
  { value: 'loads', label: 'Loads' },
  { value: 'muscles', label: 'Muscles' },
]

type Colors = 'goal' | 'comparison'

const COLORS: { value: Colors; label: string }[] = [
  { value: 'goal', label: 'Goal' },
  { value: 'comparison', label: 'Comparison' },
]

export function History() {
  const [params, setParams] = useSearchParams()
  const [period, setPeriod] = usePeriod()
  const all = useList(db.workouts)
  const exercises = useList(db.exercises)
  const machines = useList(db.machines)
  const chosenGoals = useList(db.goals)
  if (!all || !exercises || !machines || !chosenGoals) return null
  const workouts = finishedWorkouts(all)
  const view = VIEWS.find(({ value }) => value === params.get('view'))?.value ?? 'workouts'
  const colors = COLORS.find(({ value }) => value === params.get('colors'))?.value ?? 'goal'
  const show = (next: Record<string, string>) => setParams(next, { replace: true })

  return (
    <Screen
      title="History"
      page={view}
      action={
        view === 'loads' ? (
          <Link className="icon-button" to="/history/chart" aria-label="Choose the chart">
            <SettingsIcon />
          </Link>
        ) : (
          view === 'muscles' && (
            <Link className="text-button" to="/history/goals">
              Goals
            </Link>
          )
        )
      }
    >
      <Choice variant="tabs" label="What to see" options={VIEWS} value={view} onChange={(view) => show({ view })} />
      {workouts.length === 0 ? (
        <EmptyState title="No workouts yet" text="Your workouts, the loads you used and the sets per muscle will appear here." />
      ) : view === 'workouts' ? (
        <WorkoutsByMonth workouts={workouts} />
      ) : view === 'loads' ? (
        <LoadsList {...{ workouts, exercises, machines }} />
      ) : (
        <>
          <PeriodChoice value={period} onChange={setPeriod} />
          <Choice
            variant="tabs"
            label="Colours"
            options={COLORS}
            value={colors}
            onChange={(next) =>
              setParams(
                (current) => {
                  current.set('colors', next)
                  return current
                },
                { replace: true },
              )
            }
          />
          <Muscles {...{ workouts, period, colors, chosenGoals }} />
        </>
      )}
    </Screen>
  )
}

function WorkoutsByMonth({ workouts }: { workouts: Workout[] }) {
  const months: { title: string; workouts: Workout[] }[] = []
  for (const workout of workouts) {
    const text = new Date(workout.startedAt).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' })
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
              <Link className="row" to={`/history/${workout.id}`}>
                <span className="day">
                  <strong>{date.getDate()}</strong>
                  {date.toLocaleDateString(LOCALE, { weekday: 'short' })}
                </span>
                <span className="row-text">
                  <strong>{workout.name}</strong>
                  <span>
                    {count(doneEntries(workout).length, 'exercise', 'exercises')}, {durationMinutes(workout)} min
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

function Muscles({ workouts, period, colors, chosenGoals }: { workouts: Workout[]; period: Period; colors: Colors; chosenGoals: MuscleGoal[] }) {
  const now = Date.now()
  const totals = weeklySets(inPeriod(workouts, period, now), weeksIn(workouts, period, now))
  if (totals.length === 0) return <EmptyState title="No sets" text="There are no muscle sets in this period." />
  const linkTo = (muscle: MuscleId) => `/history/muscles/${muscle}?days=${period}`
  return colors === 'goal' ? <GoalOverview {...{ totals, linkTo }} goals={goalsFrom(chosenGoals)} average={period !== 7} /> : <ShareOverview {...{ totals, linkTo }} />
}
