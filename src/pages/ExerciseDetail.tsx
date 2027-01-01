import { Link, Navigate, useParams } from 'react-router'
import { MuscleSummary } from '../components/MuscleLevels'
import { Screen } from '../components/Screen'
import { db } from '../data/db'
import { exerciseSummary } from '../lib/labels'
import { trendPath, useGoBack } from '../lib/navigation'
import { useList } from '../lib/useData'

export function ExerciseDetail() {
  const { id } = useParams()
  const goBack = useGoBack('/esercizi')
  const machines = useList(db.machines)
  const exercises = useList(db.exercises)
  if (!machines || !exercises) return null
  const exercise = exercises.find((candidate) => candidate.id === id)
  if (!exercise) return <Navigate to="/esercizi" replace />
  const machine = machines.find((candidate) => candidate.id === exercise.machineId)

  return (
    <Screen
      title={exercise.name}
      onBack={() => goBack()}
      footer={
        <>
          <Link className="button button-secondary" to={trendPath(exercise.id, exercise.machineId)}>
            Andamento
          </Link>
          <Link className="button button-secondary" to={`/esercizi/${exercise.id}/modifica`}>
            Modifica
          </Link>
        </>
      }
    >
      <p className="hint">{exerciseSummary(exercise, machine)}</p>
      {exercise.settings.length > 0 && (
        <dl className="settings">
          {exercise.settings.map(({ name, value }, index) => (
            <div key={index}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {(exercise.equipment !== 'cardio' || exercise.muscles.length > 0) && <MuscleSummary muscles={exercise.muscles} />}
      {exercise.notes && <p className="notes">{exercise.notes}</p>}
    </Screen>
  )
}
