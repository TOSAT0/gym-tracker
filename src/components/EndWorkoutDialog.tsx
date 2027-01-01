import { db, remove } from '../data/db'
import type { Workout } from '../data/types'
import { updateActive } from '../data/workouts'
import { useGoHome } from '../lib/navigation'
import { doneCount, finish } from '../rules/session'
import { ConfirmDialog } from './ConfirmDialog'

export function EndWorkoutDialog({ workout, onCancel }: { workout: Workout; onCancel: () => void }) {
  const goHome = useGoHome()
  const sets = workout.entries.flatMap((entry) => entry.sets)
  const done = doneCount(sets)

  async function end() {
    if (done === 0) {
      await remove(db.workouts, workout.id)
      goHome()
      return
    }
    await updateActive((active) => finish(active, Date.now()))
  }

  return (
    <ConfirmDialog
      title="Terminare l’allenamento?"
      text={done === 0 ? 'Non hai registrato nessuna serie, quindi non resterà nello storico.' : `Serie fatte: ${done} su ${sets.length}. Quelle fatte restano salvate.`}
      confirm="Termina"
      cancel="Continua"
      onConfirm={end}
      onCancel={onCancel}
    />
  )
}
