import { Link, Navigate, useParams } from 'react-router'
import { StartButton } from '../components/StartButton'
import { Screen } from '../components/Screen'
import { SetsSummary } from '../components/SetsSummary'
import { db } from '../data/db'
import { placeName } from '../lib/labels'
import { useGoBack } from '../lib/navigation'
import { loadSummary, planSummary } from '../lib/plans'
import { formatClock } from '../lib/text'
import { useList } from '../lib/useData'
import { estimateDuration } from '../rules/duration'

export function PlanDetail() {
  const { id } = useParams()
  const plans = useList(db.plans)
  const exercises = useList(db.exercises)
  const machines = useList(db.machines)
  const goBack = useGoBack('/')
  if (!plans || !exercises || !machines) return null
  const plan = plans.find((candidate) => candidate.id === id)
  if (!plan) return <Navigate to="/" replace />
  const rows = plan.items.flatMap((item) => {
    const exercise = exercises.find((candidate) => candidate.id === item.exerciseId)
    return exercise ? { item, exercise, machine: machines.find((candidate) => candidate.id === exercise.machineId) } : []
  })
  const duration = estimateDuration(rows.map(({ item }) => item))

  return (
    <Screen
      title={plan.name}
      onBack={() => goBack()}
      footer={
        <>
          <Link className="button button-secondary" to={`/schede/${plan.id}/modifica`}>
            Modifica
          </Link>
          {rows.length > 0 && <StartButton plan={plan} />}
        </>
      }
    >
      <p className="hint">{planSummary(rows.length, duration)}</p>
      <ul className="rows">
        {rows.map(({ item, exercise, machine }, index) => (
          <li key={item.id} className="row">
            <span className="row-text">
              <strong>{exercise.name}</strong>
              <span>{placeName(exercise, machine)}</span>
              {loadSummary(item) && <span>{loadSummary(item)}</span>}
              <span>{restSummary(item.sets.length > 1 ? item.restBetweenSets : null, index < rows.length - 1 ? item.restAfter : null)}</span>
            </span>
            <SetsSummary item={item} />
          </li>
        ))}
      </ul>
      <Link className="text-button" to="/schede/nuova" state={{ copyOf: plan.id }}>
        Copia scheda
      </Link>
    </Screen>
  )
}

/** Le pause che servono davvero: tra le serie se sono più di una, dopo l'esercizio se non è l'ultimo. */
function restSummary(between: number | null, after: number | null): string {
  const parts = [between !== null && `${formatClock(between)} tra le serie`, after !== null && `${formatClock(after)} dopo`].filter(Boolean)
  return parts.length === 0 ? '' : `Pausa ${parts.join(', ')}`
}
