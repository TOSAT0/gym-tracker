import { Link, Navigate, useParams } from 'react-router'
import { StartButton } from '../components/StartButton'
import { Screen } from '../components/Screen'
import { SetsSummary } from '../components/SetsSummary'
import { db } from '../data/db'
import { placeName } from '../lib/labels'
import { useGoBack } from '../lib/navigation'
import { loadSummary, planSummary } from '../lib/plans'
import { count, formatClock } from '../lib/text'
import { useList } from '../lib/useData'
import { estimateDuration } from '../rules/duration'
import { canWarmUp } from '../rules/warmup'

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
          <Link className="button button-secondary" to={`/plans/${plan.id}/edit`}>
            Edit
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
              {item.warmup && canWarmUp(exercise, item.mode) && <span>{count(item.warmup, 'warm-up set', 'warm-up sets')}</span>}
              {loadSummary(item) && <span>{loadSummary(item)}</span>}
              <span>{restSummary(item.sets.length > 1 ? item.restBetweenSets : null, index < rows.length - 1 ? item.restAfter : null)}</span>
            </span>
            <SetsSummary item={item} />
          </li>
        ))}
      </ul>
      <Link className="text-button" to="/plans/new" state={{ copyOf: plan.id }}>
        Copy plan
      </Link>
    </Screen>
  )
}

/** The rests that are really needed: between sets if there is more than one, after the exercise if it is not the last. */
function restSummary(between: number | null, after: number | null): string {
  const parts = [between !== null && `${formatClock(between)} between sets`, after !== null && `${formatClock(after)} after`].filter(Boolean)
  return parts.length === 0 ? '' : `Rest ${parts.join(', ')}`
}
