import { useNavigate } from 'react-router'
import type { Plan } from '../data/types'
import { begin } from '../data/workouts'
import { unlockSound } from '../lib/alert'
import { useActiveWorkout } from '../lib/useWorkout'
import { Button } from './Button'

/** Avvia la scheda, o torna all'allenamento già in corso. */
export function StartButton({ plan }: { plan: Plan }) {
  const navigate = useNavigate()
  const workout = useActiveWorkout()
  if (workout === undefined) return null

  async function start() {
    unlockSound()
    await begin(plan)
    void navigate('/allenamento')
  }

  return <Button onClick={start}>{workout ? 'Riprendi' : 'Inizia'}</Button>
}
