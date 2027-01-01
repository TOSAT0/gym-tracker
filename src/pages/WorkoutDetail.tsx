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
import { count, formatDay } from '../lib/text'
import { useList } from '../lib/useData'
import { doneEntries, doneSets, durationMinutes, isFinished } from '../rules/history'
import { setsPerMuscle, trainedTargets } from '../rules/muscleSets'

export function WorkoutDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const goBack = useGoBack('/storico')
  const workouts = useList(db.workouts)
  const exercises = useList(db.exercises)
  const machines = useList(db.machines)
  if (!workouts || !exercises || !machines) return null
  const workout = workouts.find((candidate) => candidate.id === id && isFinished(candidate))
  if (!workout) return <Navigate to="/storico" replace />
  const entries = doneEntries(workout)
  const start = new Date(workout.startedAt)

  async function again(done: Workout) {
    unlockSound()
    await repeat(done)
    void navigate('/allenamento')
  }

  return (
    <Screen
      title={workout.name}
      subtitle={`${formatDay(workout.startedAt)}, ${start.toLocaleTimeString('it', { hour: '2-digit', minute: '2-digit' })}`}
      onBack={() => goBack()}
      footer={
        <>
          <Link className="button button-secondary" to={`/storico/${workout.id}/modifica`}>
            Modifica
          </Link>
          <Link className="button button-secondary" to={`/storico/${workout.id}/riepilogo`}>
            Riepilogo
          </Link>
        </>
      }
    >
      <div className="exercise-now">
        <BodyFigure targets={trainedTargets(setsPerMuscle(entries))} width={112} />
        <div>
          <strong>{count(durationMinutes(workout), 'minuto', 'minuti')}</strong>
          <span>{count(entries.length, 'esercizio', 'esercizi')}</span>
          <span>{entries.flatMap(doneSets).length} serie</span>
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
          Ripeti questo allenamento
        </Button>
      )}
    </Screen>
  )
}
