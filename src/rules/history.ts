import type { LoggedSet, Workout, WorkoutEntry } from '../data/types'

export type HistoryPoint = {
  workoutId: string
  date: number
  sets: LoggedSet[]
  /** Carico più alto tra le serie fatte, in kg. */
  maxLoad: number
}

export function doneSets(entry: WorkoutEntry) {
  return entry.sets.filter((set) => set.result !== null)
}

/** Carico più alto tra le serie fatte. Null se non ce ne sono. */
export function maxLoad(sets: LoggedSet[]): number | null {
  const loads = sets.flatMap((set) => (set.result ? [set.result.load] : []))
  return loads.length > 0 ? Math.max(...loads) : null
}

/**
 * Storico di un esercizio su una macchina, dal più vecchio.
 * Lo stesso esercizio su un'altra macchina ha uno storico a parte.
 */
export function exerciseHistory(workouts: Workout[], exerciseId: string, machineId: string | null): HistoryPoint[] {
  return workouts
    .filter((workout) => workout.finishedAt !== null && workout.deletedAt === null)
    .toSorted((a, b) => a.startedAt - b.startedAt)
    .flatMap((workout) => {
      const sets = workout.entries
        .filter((entry) => entry.exerciseId === exerciseId && entry.machineId === machineId)
        .flatMap(doneSets)
      const max = maxLoad(sets)
      return max === null ? [] : [{ workoutId: workout.id, date: workout.startedAt, sets, maxLoad: max }]
    })
}

export const isFinished = ({ finishedAt, deletedAt }: Workout) => finishedAt !== null && deletedAt === null

/** Allenamenti finiti, dal più recente. */
export const finishedWorkouts = (workouts: Workout[]) => workouts.filter(isFinished).toSorted((a, b) => b.startedAt - a.startedAt)

/** Esercizi con almeno una serie fatta. */
export const doneEntries = ({ entries }: Workout) => entries.filter((entry) => doneSets(entry).length > 0)

export const durationMinutes = ({ startedAt, finishedAt }: Workout) => Math.max(1, Math.round(((finishedAt ?? startedAt) - startedAt) / 60000))

/** Cosa seguire nel tempo: il carico, oppure secondi o ripetizioni se l'esercizio si fa senza peso. */
export type Measure = 'load' | 'seconds' | 'reps'

export function measureOf(points: HistoryPoint[]): Measure {
  if (points.some(({ maxLoad: load }) => load > 0)) return 'load'
  return points.at(-1)?.sets[0]?.result?.seconds ? 'seconds' : 'reps'
}

export const bestOf = ({ sets }: HistoryPoint, measure: Measure) => Math.max(...sets.map(({ result }) => result?.[measure] ?? 0))

export type TrainedExercise = { exerciseId: string; machineId: string | null; name: string; lastAt: number }

/** Esercizi già svolti, separati per macchina, con il nome più recente. */
export function trainedExercises(workouts: Workout[]): TrainedExercise[] {
  const found = new Map<string, TrainedExercise>()
  for (const workout of finishedWorkouts(workouts)) {
    for (const { exerciseId, machineId, exerciseName } of doneEntries(workout)) {
      const key = `${exerciseId}/${machineId}`
      if (!found.has(key)) found.set(key, { exerciseId, machineId, name: exerciseName, lastAt: workout.startedAt })
    }
  }
  return [...found.values()]
}
