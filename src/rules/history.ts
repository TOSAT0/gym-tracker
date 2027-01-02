import type { LoggedSet, Workout, WorkoutEntry } from '../data/types'

export type HistoryPoint = {
  workoutId: string
  date: number
  sets: LoggedSet[]
  /** Highest load among the sets done, in kg. */
  maxLoad: number
}

export function doneSets(entry: WorkoutEntry) {
  return entry.sets.filter((set) => set.result !== null)
}

/** Highest load among the sets done. Null if there are none. */
export function maxLoad(sets: LoggedSet[]): number | null {
  const loads = sets.flatMap((set) => (set.result ? [set.result.load] : []))
  return loads.length > 0 ? Math.max(...loads) : null
}

/**
 * History of an exercise on a machine, oldest first.
 * The same exercise on another machine has its own history.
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

/** Finished workouts, most recent first. */
export const finishedWorkouts = (workouts: Workout[]) => workouts.filter(isFinished).toSorted((a, b) => b.startedAt - a.startedAt)

/** Exercises with at least one set done. */
export const doneEntries = ({ entries }: Workout) => entries.filter((entry) => doneSets(entry).length > 0)

export const durationMinutes = ({ startedAt, finishedAt }: Workout) => Math.max(1, Math.round(((finishedAt ?? startedAt) - startedAt) / 60000))

/** What to follow over time: the load, or seconds or reps if the exercise uses no weight. */
export type Measure = 'load' | 'seconds' | 'reps'

export function measureOf(points: HistoryPoint[]): Measure {
  if (points.some(({ maxLoad: load }) => load > 0)) return 'load'
  return points.at(-1)?.sets[0]?.result?.seconds ? 'seconds' : 'reps'
}

export const bestOf = ({ sets }: HistoryPoint, measure: Measure) => Math.max(...sets.map(({ result }) => result?.[measure] ?? 0))

export type TrainedExercise = { exerciseId: string; machineId: string | null; name: string; lastAt: number }

/** Exercises already done, split by machine, with their most recent name. */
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
