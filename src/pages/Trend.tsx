import { Link, Navigate, useParams } from 'react-router'
import { EmptyState } from '../components/EmptyState'
import { NextIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { LoadAndRepsCharts, StepsChart } from '../components/RepsCharts'
import { TrendChart } from '../components/TrendChart'
import { db } from '../data/db'
import type { Exercise, Machine } from '../data/types'
import { exerciseSummary } from '../lib/labels'
import { useGoBack } from '../lib/navigation'
import { type Chart, useChart } from '../lib/preferences'
import { doneSummary, formatBest } from '../lib/plans'
import { count, formatDate, formatDecimal } from '../lib/text'
import { useList } from '../lib/useData'
import { bodyLoadOf, bodyShare } from '../rules/body'
import { bestOf, exerciseHistory, type HistoryPoint, type Measure, measureOf, trainedExercises } from '../rules/history'
import { nextStep } from '../rules/progression'
import { estimatedMax, groupByLoad, repsPoints, totalVolume } from '../rules/trend'

const TITLES: Record<Measure, string> = { load: 'Highest load', seconds: 'Longest time', reps: 'Reps in one set' }

const SHOWN = 20

const modeOf = ({ sets }: HistoryPoint) => (sets[0]?.result?.seconds ? 'time' : 'reps')

export function Trend() {
  const { exerciseId = '', machineId = null } = useParams()
  const goBack = useGoBack('/history?view=loads')
  const workouts = useList(db.workouts)
  const exercises = useList(db.exercises)
  const machines = useList(db.machines)
  const weighings = useList(db.weighings)
  const [chart] = useChart()
  if (!workouts || !exercises || !machines || !weighings) return null
  const exercise = exercises.find(({ id }) => id === exerciseId)
  const name = exercise?.name ?? trainedExercises(workouts).find((trained) => trained.exerciseId === exerciseId)?.name
  if (!name) return <Navigate to="/history" replace />
  const points = exerciseHistory(workouts, exerciseId, machineId)
  const machine = machines.find(({ id }) => id === machineId)
  const bodyAt = bodyLoadOf(weighings, exercise)
  const byReps = points.every((point) => modeOf(point) === 'reps')
  /** With a chart in kilos, the list also shows that day's body weight. */
  const shownBody = byReps && (chart === 'strength' || chart === 'volume') ? bodyAt : undefined

  return (
    <Screen title={name} subtitle={exercise && exerciseSummary(exercise, machine)} onBack={() => goBack()}>
      {points.length === 0 ? (
        <EmptyState title="No sets yet" text="Here you will see how your loads change, one workout after another." />
      ) : (
        <>
          <NextIncrease {...{ points, exercise, machine, bodyAt }} />
          <Charts points={points.slice(-SHOWN)} {...{ exercise, machine, chart, bodyAt }} />
          <AllTimes {...{ points, bodyAt: shownBody }} />
        </>
      )}
    </Screen>
  )
}

type PointsProps = {
  points: HistoryPoint[]
  exercise?: Exercise
  machine?: Machine
  /** Share of body weight lifted on a given date, if known. */
  bodyAt?: (time: number) => number
}

const textOf = (point: HistoryPoint) => doneSummary({ mode: modeOf(point) }, point.sets)

const kg = (load: number) => `${formatDecimal(load)} kg`

function NextIncrease({ points, exercise, machine, bodyAt }: PointsProps) {
  const last = points.at(-1)!
  const step = nextStep(last.sets, exercise, machine, bodyAt?.(last.date))
  if (!step) return null
  const { from, to, reps, goals, missing } = step
  return (
    <div className="next-step">
      <span>Next increase</span>
      <strong>
        {from > 0 ? `From ${kg(from)} to ${kg(to)}` : kg(to)}
        {exercise?.equipment === 'bodyweight' && ' added'}
      </strong>
      <span>
        {missing === 0
          ? `Last time you did ${reps.join(', ')}: you can go up.`
          : `When you do ${goals.join(', ')}. Last time ${reps.join(', ')}: ${count(missing, 'rep', 'reps')} to go.`}
      </span>
    </div>
  )
}

/** The chosen chart, or the most suitable one if the exercise is timed or bodyweight. */
function Charts({ points, exercise, machine, chart, bodyAt }: PointsProps & { chart: Chart }) {
  const measure = measureOf(points)
  const line = (label: string, valueOf: (point: HistoryPoint) => number, format: (value: number) => string, note?: string) => (
    <TrendChart {...{ label, format, note }} points={points.map((point) => ({ key: point.workoutId, value: valueOf(point), date: formatDate(point.date), text: textOf(point) }))} />
  )
  if (points.some((point) => modeOf(point) === 'time')) return line(TITLES[measure], (point) => bestOf(point, measure), (value) => formatBest(value, measure))
  if (bodyAt && (chart === 'strength' || chart === 'volume')) {
    const share = bodyShare(exercise)!
    const note = `${share === 1 ? 'Your weight' : `${share * 100}% of your weight`} on that day, plus the added load${chart === 'volume' ? ', times the reps' : ''}.`
    const valueOf = chart === 'volume' ? totalVolume : estimatedMax
    return line(chart === 'volume' ? 'Total kilos' : 'Estimated strength', (point) => valueOf(point, bodyAt(point.date)), kg, note)
  }
  const weighted = measure === 'load' && exercise?.equipment !== 'bodyweight'
  if (chart === 'strength' && weighted) return line('Estimated strength', (point) => estimatedMax(point), kg, 'How much you could lift just once, calculated from weight and reps.')
  if (chart === 'volume' && weighted) return line('Total kilos', (point) => totalVolume(point), kg, 'Weight times reps, adding up all the sets.')
  const reps = repsPoints(points, exercise, machine, bodyAt)
  return chart === 'both' ? <LoadAndRepsCharts points={reps} /> : <StepsChart points={reps} />
}

/** Body weight and added load, like "75.3 + 7.5 kg". */
function bodyText(load: number, { sets }: HistoryPoint): string {
  const extra = [...new Set(sets.map(({ result }) => result?.load ?? 0))]
  return extra.some((value) => value > 0) ? `${formatDecimal(load)} + ${extra.map(formatDecimal).join(' / ')} kg` : kg(load)
}

function AllTimes({ points, bodyAt }: Pick<PointsProps, 'points' | 'bodyAt'>) {
  const measure = measureOf(points)
  const byLoad = measure === 'load' && points.every((point) => modeOf(point) === 'reps')
  const groups = byLoad && !bodyAt ? groupByLoad(points.map((point) => ({ ...point, load: point.maxLoad }))).toReversed() : [{ load: 0, start: 0, points }]
  return (
    <section className="group">
      <h2>Every time</h2>
      {groups.map(({ load, start, points: group }) => (
        <div key={start}>
          {byLoad && !bodyAt && <h3>{kg(load)}</h3>}
          <ul className="rows">
            {group.toReversed().map((point) => {
              const sameLoad = new Set(point.sets.map(({ result }) => result?.load)).size === 1
              return (
                <li key={point.workoutId}>
                  <Link className="row" to={`/history/${point.workoutId}`}>
                    <span className="row-text">
                      <strong>{formatDate(point.date)}</strong>
                      {bodyAt ? <span>{bodyText(bodyAt(point.date), point)}</span> : (!byLoad || !sameLoad) && <span>{textOf(point)}</span>}
                    </span>
                    <span className="best">{byLoad || bodyAt ? point.sets.map(({ result }) => result?.reps).join(', ') : formatBest(bestOf(point, measure), measure)}</span>
                    <NextIcon />
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </section>
  )
}
