import type { Exercise, LoggedSet, Machine, Mode, Workout, WorkoutEntry } from '../data/types'
import { nearestLoad } from './loads'
import { pendingSet, sessionOf, without } from './session'

export const WARMUP_REPS = 6

/** In seconds. Applies unless the exercise's rest between sets is even shorter. */
const WARMUP_REST = 60

/** Share of the working load in each warm-up set, by how many there are. */
const SHARES = [[], [0.8], [0.4, 0.8], [0.4, 0.6, 0.8]]

export const MAX_WARMUP = SHARES.length - 1

export type WarmupSet = { share: number; load: number }

/** The warm-up is calculated from the load, so it does not apply to bodyweight, cardio and timed sets. */
export const canWarmUp = ({ equipment }: Pick<Exercise, 'equipment'>, mode: Mode) => mode === 'reps' && (equipment === 'machine' || equipment === 'freeWeights')

/** Warm-up sets for a working load. Without a working load the weight stays zero. */
export const warmupSets = (count: number, load: number, exercise?: Exercise, machine?: Machine): WarmupSet[] =>
  (SHARES[count] ?? []).map((share) => ({ share, load: load > 0 ? nearestLoad(load * share, exercise, machine) : 0 }))

export const warmupRest = ({ restBetweenSets }: { restBetweenSets: number }) => Math.min(WARMUP_REST, restBetweenSets)

const started = (sets: LoggedSet[]) => sets.some(({ result }) => result !== null)

/** Next warm-up set, or -1 if there are none or the real sets have already started. */
export const pendingWarmup = ({ warmup, sets }: WorkoutEntry) => (!warmup || started(sets) ? -1 : warmup.indexOf(false))

/** Last warm-up set done, the only one that can be reopened. */
export const lastWarmup = ({ warmup, sets }: WorkoutEntry) => (!warmup || started(sets) ? -1 : warmup.lastIndexOf(true))

const withWarmup = (workout: Workout, entryId: string, warmup: boolean[] | undefined): Workout => ({
  ...workout,
  entries: workout.entries.map((entry) => {
    if (entry.id !== entryId) return entry
    return warmup ? { ...entry, warmup } : without(entry, 'warmup')
  }),
})

/** Ticks the next warm-up set and starts a short rest. */
export function completeWarmup(workout: Workout, entryId: string, at: number): Workout {
  const entry = workout.entries.find(({ id }) => id === entryId)
  const index = entry ? pendingWarmup(entry) : -1
  if (!entry || index < 0 || pendingSet(entry) < 0) return workout
  const seconds = warmupRest(entry)
  const rest = seconds > 0 ? { startedAt: at, endsAt: at + seconds * 1000, stoppedAt: null, set: { entryId, index: -1 } } : null
  return {
    ...withWarmup(workout, entryId, entry.warmup!.with(index, true)),
    session: { ...sessionOf(workout), activeId: entryId, rest, timer: null, timed: null },
  }
}

/** Puts the last warm-up set back among those to do and ends the rest. */
export function reopenWarmup(workout: Workout, entryId: string): Workout {
  const entry = workout.entries.find(({ id }) => id === entryId)
  const index = entry ? lastWarmup(entry) : -1
  if (!entry || index < 0) return workout
  return { ...withWarmup(workout, entryId, entry.warmup!.with(index, false)), session: { ...sessionOf(workout), entryId, activeId: entryId, rest: null, timer: null, timed: null } }
}

/** Removes the warm-up from this workout, with its rest if it is running. */
export function skipWarmup(workout: Workout, entryId: string): Workout {
  const session = sessionOf(workout)
  const resting = session.rest?.set.entryId === entryId && session.rest.set.index < 0
  return { ...withWarmup(workout, entryId, undefined), session: resting ? { ...session, rest: null } : session }
}
