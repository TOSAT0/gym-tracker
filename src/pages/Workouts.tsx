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
    void navigate('/allenamento')
  }

  return (
    <Screen
      title="Allenamenti"
      action={
        <Link className="icon-button" to="/impostazioni" aria-label="Impostazioni">
          <SettingsIcon />
        </Link>
      }
    >
      <InstallCard />
      {active && <ActiveCard workout={active} />}
      {plans.length === 0 && <EmptyState title="Nessuna scheda" text="Crea la prima: scegli gli esercizi, le serie e le pause." />}
      {sorted.length > 0 && (
        <section className="group">
          <h2>Le tue schede</h2>
          <ul className="rows">
            {sorted.map((plan) => (
              <li key={plan.id}>
                <Link className="row" to={`/schede/${plan.id}`}>
                  <span className="row-text">
                    <strong>{plan.name}</strong>
                    <span>{planSummary(itemsOf(plan).length, estimateDuration(itemsOf(plan)))}</span>
                    {lastDone.has(plan.id) && <span>Ultima volta: {new Date(lastDone.get(plan.id)!).toLocaleDateString('it', { day: 'numeric', month: 'long' })}</span>}
                  </span>
                  <span className="small-button">Apri</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Link className="button button-secondary" to="/schede/nuova">
        <PlusIcon />
        Nuova scheda
      </Link>
      {!active && (
        <Button variant="secondary" onClick={startFree}>
          Allenamento libero
        </Button>
      )}
      <p className="version">{VERSION_TEXT}</p>
      <p className="credit">Figura dei muscoli: Humanome (humanome.co), da Z-Anatomy e BodyParts3D, CC BY-SA 4.0, modificata</p>
    </Screen>
  )
}

function ActiveCard({ workout }: { workout: Workout }) {
  const sets = workout.entries.flatMap((entry) => entry.sets)
  return (
    <section className="main-card">
      <div>
        <h2>{workout.name}</h2>
        <span>Allenamento in corso</span>
        <span>
          {doneCount(sets)} serie su {sets.length}
        </span>
      </div>
      <Link className="button" to="/allenamento">
        Riprendi
      </Link>
    </section>
  )
}
