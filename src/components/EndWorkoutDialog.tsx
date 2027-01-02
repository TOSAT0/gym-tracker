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
      title="End the workout?"
      text={done === 0 ? 'You have not logged any sets, so it will not appear in your history.' : `Sets done: ${done} of ${sets.length}. The ones you did stay saved.`}
      confirm="End"
      cancel="Continue"
      onConfirm={end}
      onCancel={onCancel}
    />
  )
}
