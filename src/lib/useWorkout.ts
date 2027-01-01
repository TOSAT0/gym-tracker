import { liveQuery } from 'dexie'
import { useEffect, useState } from 'react'
import type { Workout } from '../data/types'
import { activeWorkout } from '../data/workouts'
import { preference } from './preferences'

/** Allenamento in corso: undefined durante la prima lettura, null se non c'è. */
export function useActiveWorkout(): Workout | null | undefined {
  const [workout, setWorkout] = useState<Workout | null>()
  useEffect(() => {
    const subscription = liveQuery(async () => (await activeWorkout()) ?? null).subscribe(setWorkout)
    return () => subscription.unsubscribe()
  }, [])
  return workout
}

const secondsLeft = (endsAt: number) => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))

/** Secondi che mancano a un'ora. Zero se è passata o non c'è. */
export function useSecondsLeft(endsAt: number | undefined): number {
  const [, refresh] = useState(0)
  const left = endsAt === undefined ? 0 : secondsLeft(endsAt)
  useEffect(() => {
    if (endsAt === undefined || secondsLeft(endsAt) === 0) return
    const timer = setInterval(() => {
      const next = secondsLeft(endsAt)
      refresh(next)
      if (next === 0) clearInterval(timer)
    }, 200)
    return () => clearInterval(timer)
  }, [endsAt])
  return left
}

/** Tiene lo schermo acceso finché la schermata è aperta. Il blocco si perde uscendo dall'app e va chiesto di nuovo al ritorno. */
export function useKeepAwake() {
  useEffect(() => {
    if (!preference('keepAwake') || !navigator.wakeLock) return
    let lock: WakeLockSentinel | undefined
    let closed = false
    const acquire = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (closed) void next.release()
        else lock = next
      } catch {
        // Negato, per esempio con la batteria quasi scarica: l'allenamento funziona lo stesso.
      }
    }
    void acquire()
    document.addEventListener('visibilitychange', acquire)
    return () => {
      closed = true
      document.removeEventListener('visibilitychange', acquire)
      void lock?.release()
    }
  }, [])
}
