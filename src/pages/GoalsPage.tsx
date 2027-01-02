import { useState } from 'react'
import { Button } from '../components/Button'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Screen } from '../components/Screen'
import { NumberStepper } from '../components/Stepper'
import { db, remove, save } from '../data/db'
import { MUSCLE_IDS, type MuscleId, muscleInfo } from '../data/muscles'
import { useGoBack } from '../lib/navigation'
import { useList } from '../lib/useData'
import { goalsFrom, STANDARD_GOALS } from '../rules/goals'

const AREAS = [...new Set(MUSCLE_IDS.map((id) => muscleInfo(id).area))]

async function choose(muscle: MuscleId, sets: number) {
  if (sets === STANDARD_GOALS[muscle]) await remove(db.goals, muscle)
  else await save(db.goals, { id: muscle, sets })
}

async function reset() {
  await db.transaction('rw', db.goals, async () => {
    for (const id of await db.goals.toCollection().primaryKeys()) await remove(db.goals, id)
  })
}

export function GoalsPage() {
  const goBack = useGoBack('/history?view=muscles')
  const chosen = useList(db.goals)
  const [resetting, setResetting] = useState(false)
  if (!chosen) return null
  const goals = goalsFrom(chosen)
  return (
    <>
      <Screen
        title="Muscle goals"
        subtitle="Sets a week"
        onBack={() => goBack()}
        footer={
          <Button variant="secondary" disabled={chosen.length === 0} onClick={() => setResetting(true)}>
            Restore the standard values
          </Button>
        }
      >
        <p className="hint">The standard values are based on studies of muscle growth. For lower back, rotator cuff, forearms, adductors and core there are few studies: 5 is an estimate.</p>
        {AREAS.map((area) => (
          <section key={area} className="group">
            <h2>{area}</h2>
            {MUSCLE_IDS.filter((id) => muscleInfo(id).area === area).map((id) => (
              <div key={id} className="rest-line">
                <span>
                  {muscleInfo(id).name}
                  {goals[id] !== STANDARD_GOALS[id] && <small>Standard {STANDARD_GOALS[id]}</small>}
                </span>
                <NumberStepper label={muscleInfo(id).name} value={goals[id]} min={1} integer onChange={(sets) => void choose(id, sets)} />
              </div>
            ))}
          </section>
        ))}
      </Screen>
      {resetting && (
        <ConfirmDialog
          title="Restore the standard values?"
          text="The goals you changed go back to their starting values."
          confirm="Restore"
          onConfirm={() => {
            setResetting(false)
            void reset()
          }}
          onCancel={() => setResetting(false)}
        />
      )}
    </>
  )
}
