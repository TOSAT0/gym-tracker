import type { Exercise, LoggedSet, PlanItem, Workout, WorkoutEntry } from '../data/types'
import { headLevels, topLevel } from './activation'
import { SET_WEIGHT } from './muscleSets'
import { doneCount, pendingSet, sessionOf } from './session'
import { canWarmUp } from './warmup'

/** How much the parts count compared with the whole muscle when comparing two exercises. */
const HEAD_SHARE = 0.3

const MIN_SIMILARITY = 0.5

const MAX_RESULTS = 6

function profile({ muscles }: Pick<Exercise, 'muscles'>): Map<string, number> {
  return new Map(
    muscles.flatMap((target) => [
      [target.muscle, SET_WEIGHT[topLevel(target)]] as const,
      ...(typeof target.level === 'string' ? [] : Object.entries(headLevels(target)).map(([head, level]) => [`${target.muscle}/${head}`, HEAD_SHARE * SET_WEIGHT[level!]] as const)),
    ]),
  )
}

/** From 0 to 1, by the muscles in common and how hard they work. */
export function similarity(a: Pick<Exercise, 'muscles'>, b: Pick<Exercise, 'muscles'>): number {
  const [first, second] = [profile(a), profile(b)]
  const product = (x: Map<string, number>, y: Map<string, number>) => [...x].reduce((sum, [key, value]) => sum + value * (y.get(key) ?? 0), 0)
  const size = Math.sqrt(product(first, first) * product(second, second))
  return size === 0 ? 0 : product(first, second) / size
}

export type Alternatives = {
  others: Exercise[]
  /** On the machine being left: useful only if it is not busy. */
  sameMachine: Exercise[]
}

/** Exercises that can replace one, most similar first. Those already planned in the workout are left out. */
export function alternatives(entry: WorkoutEntry, workout: Workout, exercises: Exercise[]): Alternatives {
  const present = new Set(workout.entries.map(({ exerciseId }) => exerciseId))
  const free = exercises.filter(({ id }) => !present.has(id))
  const found =
    entry.muscles.length === 0
      ? free.filter(({ equipment, muscles }) => equipment === 'cardio' && muscles.length === 0)
      : free
          .map((exercise) => ({ exercise, score: similarity(entry, exercise) }))
          .filter(({ score }) => score >= MIN_SIMILARITY)
          .toSorted((a, b) => b.score - a.score)
          .map(({ exercise }) => exercise)
  const isSame = ({ machineId }: Exercise) => machineId !== null && machineId === entry.machineId
  return { others: found.filter((exercise) => !isSame(exercise)).slice(0, MAX_RESULTS), sameMachine: found.filter(isSame).slice(0, MAX_RESULTS) }
}

/**
 * Exercise that takes the remaining sets. Rests and number of sets stay the same,
 * goal and load are those of the last time. "start" gives the mode of an exercise never done.
 */
export function replacement(entry: WorkoutEntry, exercise: Exercise, start: PlanItem, last: LoggedSet[]): WorkoutEntry {
  const before = last.flatMap(({ result, target, targetMax }) => (result ? [{ result, goal: targetMax === undefined ? { target } : { target, targetMax } }] : []))
  const result = before[0]?.result
  const mode = result ? (result.seconds === null ? 'reps' : 'time') : start.mode
  const left = entry.sets.filter((set) => set.result === null)
  return {
    id: crypto.randomUUID(),
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    machineId: exercise.machineId,
    muscles: exercise.muscles,
    mode,
    askReps: mode === 'time' && Boolean(result?.reps),
    restBetweenSets: entry.restBetweenSets,
    restAfter: entry.restAfter,
    ...(entry.warmup && doneCount(entry.sets) === 0 && canWarmUp(exercise, mode) && { warmup: entry.warmup }),
    sets: left.map(({ target, targetMax }, index) => {
      const same = before[index] ?? before.at(-1)
      const planned = targetMax === undefined ? { target } : { target, targetMax }
      const goal = same?.goal ?? (mode === entry.mode && exercise.equipment !== 'cardio' ? planned : goalOf(start))
      return { ...goal, load: same?.result.load ?? 0, result: null }
    }),
  }
}

const goalOf = ({ sets: [first] }: PlanItem) => (first!.targetMax === undefined ? { target: first!.target } : { target: first!.target, targetMax: first!.targetMax })

/** Puts an exercise in place of another one's remaining sets. Those already done stay with the first. */
export function replaceEntry(workout: Workout, entryId: string, next: WorkoutEntry): Workout {
  const index = workout.entries.findIndex(({ id }) => id === entryId)
  const entry = workout.entries[index]
  const session = sessionOf(workout)
  if (!entry || pendingSet(entry) < 0 || session.timer || session.timed) return workout
  const done = entry.sets.filter(({ result }) => result !== null)
  const added = { ...next, replaces: done.length === 0 && entry.replaces ? entry.replaces : entry }
  const kept = done.length > 0 ? [{ ...entry, sets: done, cutShort: true }] : []
  return {
    ...workout,
    entries: workout.entries.toSpliced(index, 1, ...kept, added),
    session: { ...session, entryId: next.id, activeId: session.activeId === entryId ? next.id : session.activeId },
  }
}

/** Goes back to the replaced exercise, as long as the new one has no sets done. */
export function undoReplace(workout: Workout, entryId: string): Workout {
  const index = workout.entries.findIndex(({ id }) => id === entryId)
  const entry = workout.entries[index]
  const session = sessionOf(workout)
  if (!entry?.replaces || entry.sets.some(({ result }) => result !== null) || session.timer || session.timed) return workout
  const { replaces } = entry
  const without = workout.entries.toSpliced(index, 1)
  const at = without.findIndex(({ id }) => id === replaces.id)
  const kept = without[at]
  const restored = { ...replaces, sets: [...(kept?.sets ?? []), ...replaces.sets.filter(({ result }) => result === null)] }
  return {
    ...workout,
    entries: kept ? without.with(at, restored) : without.toSpliced(index, 0, restored),
    session: { ...session, entryId: replaces.id, activeId: session.activeId === entryId ? replaces.id : session.activeId },
  }
}
