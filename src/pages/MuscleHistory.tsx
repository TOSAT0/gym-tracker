import { Link, Navigate, useParams } from 'react-router'
import { BodyFigure } from '../components/BodyFigure'
import { NextIcon } from '../components/icons'
import { MuscleBars } from '../components/MuscleBars'
import { PeriodChoice, usePeriod } from '../components/PeriodChoice'
import { Screen } from '../components/Screen'
import { db } from '../data/db'
import { MUSCLE_IDS, muscleInfo } from '../data/muscles'
import { placeName } from '../lib/labels'
import { trendPath, useGoBack } from '../lib/navigation'
import { formatDecimal } from '../lib/text'
import { useList } from '../lib/useData'
import { makeTarget } from '../rules/activation'
import { finishedWorkouts, trainedExercises } from '../rules/history'
import { goalsFrom } from '../rules/goals'
import { barGoal, inPeriod, muscleBars, setsFor, weeklySets, weeksIn } from '../rules/periods'

export function MuscleHistory() {
  const params = useParams()
  const muscle = MUSCLE_IDS.find((id) => id === params.muscle)
  const goBack = useGoBack('/history?view=muscles')
  const [period, setPeriod] = usePeriod()
  const all = useList(db.workouts)
  const exercises = useList(db.exercises)
  const machines = useList(db.machines)
  if (!muscle) return <Navigate to="/history" replace />
  const chosenGoals = useList(db.goals)
  if (!all || !exercises || !machines || !chosenGoals) return null

  const now = Date.now()
  const goal = goalsFrom(chosenGoals)[muscle]
  const finished = finishedWorkouts(all)
  const workouts = inPeriod(finished, period, now)
  const average = weeklySets(workouts, weeksIn(finished, period, now)).find((total) => total.muscle === muscle)?.sets ?? 0
  const entries = workouts.flatMap((workout) => workout.entries)
  const sources = trainedExercises(workouts)
    .map((trained) => ({ ...trained, sets: setsFor(muscle, entries.filter(({ exerciseId, machineId }) => exerciseId === trained.exerciseId && machineId === trained.machineId)) }))
    .filter(({ sets }) => sets > 0)
    .toSorted((a, b) => b.sets - a.sets)

  return (
    <Screen title={muscleInfo(muscle).name} subtitle="Sets done" onBack={() => goBack()}>
      <PeriodChoice value={period} onChange={setPeriod} />
      <div className="muscle-average">
        <BodyFigure targets={[makeTarget(muscle, 'high')]} width={120} />
        <div>
          <strong>{formatDecimal(average)} {average === 1 ? 'set' : 'sets'}</strong>
          <span>{period === 7 ? 'in the last 7 days' : 'a week, on average'}</span>
          <span>Goal: {goal} a week</span>
        </div>
      </div>
      <MuscleBars key={period} bars={muscleBars(finished, muscle, period, now)} period={period} goal={barGoal(goal, period)} />
      <section className="group">
        <h2>From which exercises</h2>
        {sources.length === 0 && <p className="hint">None in this period.</p>}
        <ul className="rows">
          {sources.map(({ exerciseId, machineId, name, sets }) => {
            const exercise = exercises.find(({ id }) => id === exerciseId)
            return (
              <li key={`${exerciseId}/${machineId}`}>
                <Link className="row" to={trendPath(exerciseId, machineId)}>
                  <span className="row-text">
                    <strong>{name}</strong>
                    {exercise && <span>{placeName(exercise, machines.find(({ id }) => id === machineId))}</span>}
                  </span>
                  <span className="best">{formatDecimal(sets)} {sets === 1 ? 'set' : 'sets'}</span>
                  <NextIcon />
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </Screen>
  )
}
