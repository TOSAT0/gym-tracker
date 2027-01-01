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
import { useChart } from '../lib/preferences'
import { doneSummary, formatBest } from '../lib/plans'
import { count, formatDate, formatDecimal } from '../lib/text'
import { useList } from '../lib/useData'
import { bestOf, exerciseHistory, type HistoryPoint, type Measure, measureOf, trainedExercises } from '../rules/history'
import { nextStep } from '../rules/progression'
import { estimatedMax, groupByLoad, repsPoints, totalVolume } from '../rules/trend'

const TITLES: Record<Measure, string> = { load: 'Carico più alto', seconds: 'Durata più lunga', reps: 'Ripetizioni in una serie' }

const SHOWN = 20

const modeOf = ({ sets }: HistoryPoint) => (sets[0]?.result?.seconds ? 'time' : 'reps')

export function Trend() {
  const { exerciseId = '', machineId = null } = useParams()
  const goBack = useGoBack('/storico?vista=carichi')
  const workouts = useList(db.workouts)
  const exercises = useList(db.exercises)
  const machines = useList(db.machines)
  if (!workouts || !exercises || !machines) return null
  const exercise = exercises.find(({ id }) => id === exerciseId)
  const name = exercise?.name ?? trainedExercises(workouts).find((trained) => trained.exerciseId === exerciseId)?.name
  if (!name) return <Navigate to="/storico" replace />
  const points = exerciseHistory(workouts, exerciseId, machineId)
  const machine = machines.find(({ id }) => id === machineId)

  return (
    <Screen title={name} subtitle={exercise && exerciseSummary(exercise, machine)} onBack={() => goBack()}>
      {points.length === 0 ? (
        <EmptyState title="Ancora nessuna serie" text="Qui vedrai come cambiano i carichi, un allenamento dopo l’altro." />
      ) : (
        <>
          <NextIncrease {...{ points, exercise, machine }} />
          <Charts points={points.slice(-SHOWN)} {...{ exercise, machine }} />
          <AllTimes points={points} />
        </>
      )}
    </Screen>
  )
}

type PointsProps = { points: HistoryPoint[]; exercise?: Exercise; machine?: Machine }

const textOf = (point: HistoryPoint) => doneSummary({ mode: modeOf(point) }, point.sets)

const kg = (load: number) => `${formatDecimal(load)} kg`

function NextIncrease({ points, exercise, machine }: PointsProps) {
  const step = nextStep(points.at(-1)!.sets, exercise, machine)
  if (!step) return null
  const { from, to, reps, goals, missing } = step
  return (
    <div className="next-step">
      <span>Prossimo aumento</span>
      <strong>{from > 0 ? `Da ${kg(from)} a ${kg(to)}` : `${kg(to)} di zavorra`}</strong>
      <span>
        {missing === 0
          ? `L’ultima volta hai fatto ${reps.join(', ')}: puoi salire.`
          : `Quando fai ${goals.join(', ')}. L’ultima volta ${reps.join(', ')}: ${missing === 1 ? 'ti manca' : 'ti mancano'} ${count(missing, 'ripetizione', 'ripetizioni')}.`}
      </span>
    </div>
  )
}

/** Il grafico scelto, o quello più adatto se l'esercizio si fa a tempo o a corpo libero. */
function Charts({ points, exercise, machine }: PointsProps) {
  const [chart] = useChart()
  const measure = measureOf(points)
  const line = (label: string, valueOf: (point: HistoryPoint) => number, format: (value: number) => string, note?: string) => (
    <TrendChart {...{ label, format, note }} points={points.map((point) => ({ key: point.workoutId, value: valueOf(point), date: formatDate(point.date), text: textOf(point) }))} />
  )
  if (points.some((point) => modeOf(point) === 'time')) return line(TITLES[measure], (point) => bestOf(point, measure), (value) => formatBest(value, measure))
  const weighted = measure === 'load' && exercise?.equipment !== 'bodyweight'
  if (chart === 'strength' && weighted) return line('Forza stimata', estimatedMax, kg, 'Quanto potresti alzare una volta sola, calcolato da peso e ripetizioni.')
  if (chart === 'volume' && weighted) return line('Chili totali', totalVolume, kg, 'Peso per ripetizioni, sommando tutte le serie.')
  const reps = repsPoints(points, exercise, machine)
  return chart === 'both' ? <LoadAndRepsCharts points={reps} /> : <StepsChart points={reps} />
}

function AllTimes({ points }: { points: HistoryPoint[] }) {
  const measure = measureOf(points)
  const byLoad = measure === 'load' && points.every((point) => modeOf(point) === 'reps')
  const groups = byLoad ? groupByLoad(points.map((point) => ({ ...point, load: point.maxLoad }))).toReversed() : [{ load: 0, start: 0, points }]
  return (
    <section className="group">
      <h2>Tutte le volte</h2>
      {groups.map(({ load, start, points: group }) => (
        <div key={start}>
          {byLoad && <h3>{kg(load)}</h3>}
          <ul className="rows">
            {group.toReversed().map((point) => {
              const sameLoad = new Set(point.sets.map(({ result }) => result?.load)).size === 1
              return (
                <li key={point.workoutId}>
                  <Link className="row" to={`/storico/${point.workoutId}`}>
                    <span className="row-text">
                      <strong>{formatDate(point.date)}</strong>
                      {(!byLoad || !sameLoad) && <span>{textOf(point)}</span>}
                    </span>
                    <span className="best">{byLoad ? point.sets.map(({ result }) => result?.reps).join(', ') : formatBest(bestOf(point, measure), measure)}</span>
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
