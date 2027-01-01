import { useEffect } from 'react'
import { updateActive } from '../data/workouts'
import { signal, unlockSound } from '../lib/alert'
import { useActiveWorkout } from '../lib/useWorkout'
import { endRest, sessionOf, stopTimer } from '../rules/session'

/** Oltre questo ritardo l'avviso non serve più: l'app era sospesa. */
const MAX_DELAY = 5000

/** Avvisa e va avanti a fine pausa o a fine serie a tempo, qualunque schermata sia aperta. */
export function WorkoutTimers() {
  const workout = useActiveWorkout()
  const active = Boolean(workout)
  const { timer, rest } = workout ? sessionOf(workout) : {}
  const timerEnd = timer?.endsAt
  const end = timerEnd ?? (rest?.stoppedAt === null ? rest.endsAt : undefined)

  useEffect(() => {
    if (!active) return
    document.addEventListener('click', unlockSound)
    return () => document.removeEventListener('click', unlockSound)
  }, [active])

  useEffect(() => {
    if (end === undefined) return
    const isTimer = timerEnd !== undefined
    const timeout = setTimeout(
      () => {
        if (Date.now() - end < MAX_DELAY) signal()
        void updateActive((current) => {
          const session = sessionOf(current)
          if (isTimer) return session.timer?.endsAt === end ? stopTimer(current, end) : current
          return session.rest?.endsAt === end && session.rest.stoppedAt === null ? endRest(current) : current
        })
      },
      Math.max(0, end - Date.now()),
    )
    return () => clearTimeout(timeout)
  }, [end, timerEnd])

  return null
}
