import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { BodyFigure } from '../components/BodyFigure'
import { Button } from '../components/Button'
import { NextIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { db } from '../data/db'
import type { Workout } from '../data/types'
import { isActive, repeat } from '../data/workouts'
import { unlockSound } from '../lib/alert'
import { placeName } from '../lib/labels'
import { trendPath, useGoBack } from '../lib/navigation'
import { doneSummary } from '../lib/plans'
import { count, formatDay, LOCALE } from '../lib/text'
import { useList } from '../lib/useData'
import { doneEntries, doneSets, durationMinutes, isFinished } from '../rules/history'
import { setsPerMuscle, trainedTargets } from '../rules/muscleSets'

export function WorkoutDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const goBack = useGoBack('/history')
  const workouts = useList(db.workouts)
  const exercises = useList(db.exercises)
  const machines = useList(db.machines)
  if (!workouts || !exercises || !machines) return null
  const workout = workouts.find((candidate) => candidate.id === id && isFinished(candidate))
  if (!workout) return <Navigate to="/history" replace />
  const entries = doneEntries(workout)
  const start = new Date(workout.startedAt)

  async function again(done: Workout) {
    unlockSound()
    await repeat(done)
    void navigate('/workout')
  }

  return (
    <Screen
      title={workout.name}
      subtitle={`${formatDay(workout.startedAt)}, ${start.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })}`}
      onBack={() => goBack()}
      footer={
        <>
          <Link className="button button-secondary" to={`/history/${workout.id}/edit`}>
            Edit
          </Link>
          <Link className="button button-secondary" to={`/history/${workout.id}/summary`}>
            Summary
          </Link>
        </>
      }
    >
      <div className="exercise-now">
        <BodyFigure targets={trainedTargets(setsPerMuscle(entries))} width={112} />
        <div>
          <strong>{count(durationMinutes(workout), 'minute', 'minutes')}</strong>
          <span>{count(entries.length, 'exercise', 'exercises')}</span>
          <span>{count(entries.flatMap(doneSets).length, 'set', 'sets')}</span>
        </div>
      </div>
      <ul className="rows">
        {entries.map((entry) => {
          const exercise = exercises.find((candidate) => candidate.id === entry.exerciseId)
          return (
            <li key={entry.id}>
              <Link className="row" to={trendPath(entry.exerciseId, entry.machineId)}>
                <span className="row-text">
                  <strong>{entry.exerciseName}</strong>
                  {exercise && <span>{placeName(exercise, machines.find((machine) => machine.id === entry.machineId))}</span>}
                  <span className="result">{doneSummary(entry, doneSets(entry))}</span>
                </span>
                <NextIcon />
              </Link>
            </li>
          )
        })}
      </ul>
      {workout.planId === null && !workouts.some(isActive) && (
        <Button variant="secondary" onClick={() => again(workout)}>
          Repeat this workout
        </Button>
      )}
    </Screen>
  )
}
