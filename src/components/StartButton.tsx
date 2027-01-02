import { useNavigate } from 'react-router'
import type { Plan } from '../data/types'
import { begin } from '../data/workouts'
import { unlockSound } from '../lib/alert'
import { useActiveWorkout } from '../lib/useWorkout'
import { Button } from './Button'

/** Starts the plan, or goes back to the workout in progress. */
export function StartButton({ plan }: { plan: Plan }) {
  const navigate = useNavigate()
  const workout = useActiveWorkout()
  if (workout === undefined) return null

  async function start() {
    unlockSound()
    await begin(plan)
    void navigate('/workout')
  }

  return <Button onClick={start}>{workout ? 'Resume' : 'Start'}</Button>
}
