import { Link, useNavigate } from 'react-router'
import { Button } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { PlusIcon, SettingsIcon } from '../components/icons'
import { InstallCard } from '../components/InstallCard'
import { Screen } from '../components/Screen'
import { db } from '../data/db'
import type { Plan, Workout } from '../data/types'
import { begin, isActive } from '../data/workouts'
import { unlockSound } from '../lib/alert'
import { planSummary } from '../lib/plans'
import { VERSION_TEXT } from '../lib/updates'
import { useList } from '../lib/useData'
import { estimateDuration } from '../rules/duration'
import { doneCount, lastDoneByPlan } from '../rules/session'
import { LOCALE } from '../lib/text'

export function Workouts() {
  const plans = useList(db.plans)
  const exercises = useList(db.exercises)
  const workouts = useList(db.workouts)
  const navigate = useNavigate()
  if (!plans || !exercises || !workouts) return null
  const known = new Set(exercises.map(({ id }) => id))
  const itemsOf = (plan: Plan) => plan.items.filter(({ exerciseId }) => known.has(exerciseId))
  const active = workouts.find(isActive)
  const lastDone = lastDoneByPlan(workouts)
  const sorted = plans.toSorted((a, b) => a.createdAt - b.createdAt)

  async function startFree() {
    unlockSound()
    await begin(null)
    void navigate('/workout')
  }

  return (
    <Screen
      title="Workouts"
      action={
        <Link className="icon-button" to="/settings" aria-label="Settings">
          <SettingsIcon />
        </Link>
      }
    >
      <InstallCard />
      {active && <ActiveCard workout={active} />}
      {plans.length === 0 && <EmptyState title="No plans yet" text="Add your machines and exercises in the Exercises section, then create a plan with sets and rests." />}
      {sorted.length > 0 && (
        <section className="group">
          <h2>Your plans</h2>
          <ul className="rows">
            {sorted.map((plan) => (
              <li key={plan.id}>
                <Link className="row" to={`/plans/${plan.id}`}>
                  <span className="row-text">
                    <strong>{plan.name}</strong>
                    <span>{planSummary(itemsOf(plan).length, estimateDuration(itemsOf(plan)))}</span>
                    {lastDone.has(plan.id) && <span>Last time: {new Date(lastDone.get(plan.id)!).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' })}</span>}
                  </span>
                  <span className="small-button">Open</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Link className="button button-secondary" to="/plans/new">
        <PlusIcon />
        New plan
      </Link>
      {!active && (
        <Button variant="secondary" onClick={startFree}>
          Free workout
        </Button>
      )}
      <p className="version">{VERSION_TEXT}</p>
      <p className="credit">Muscle figure: Humanome (humanome.co), from Z-Anatomy and BodyParts3D, CC BY-SA 4.0, modified</p>
    </Screen>
  )
}

function ActiveCard({ workout }: { workout: Workout }) {
  const sets = workout.entries.flatMap((entry) => entry.sets)
  return (
    <section className="main-card">
      <div>
        <h2>{workout.name}</h2>
        <span>Workout in progress</span>
        <span>
          Sets done: {doneCount(sets)} of {sets.length}
        </span>
      </div>
      <Link className="button" to="/workout">
        Resume
      </Link>
    </section>
  )
}
