import type { HeadId, MuscleId } from './muscles'

/** Common fields. Deleted items stay marked, so the online copy can catch up. */
export type Stored = {
  id: string
  createdAt: number
  updatedAt: number
  deletedAt: number | null
}

export type Setting = { name: string; value: string }

/** Weight stack, plates to load, or no load at all like a treadmill. */
export type LoadType = 'stack' | 'plates' | 'none'

export type Machine = Stored & {
  brand: string
  model: string
  line: string
  loadType: LoadType
  /** How much the load can go up each time, in kg. */
  loadStep: number
  notes: string
}

export type ActivationLevel = 'low' | 'medium' | 'high'

/** A single level if the whole muscle works the same way, otherwise the level of each part involved. */
export type MuscleTarget = {
  [M in MuscleId]: {
    muscle: M
    level: ActivationLevel | ([HeadId<M>] extends [never] ? never : Partial<Record<HeadId<M>, ActivationLevel>>)
  }
}[MuscleId]

export type Equipment = 'machine' | 'freeWeights' | 'bodyweight' | 'cardio'

export type Tool = 'dumbbells' | 'barbell' | 'other'

export type Exercise = Stored & {
  name: string
  equipment: Equipment
  /** Null if the exercise uses no machine or if the machine has not been chosen yet. */
  machineId: string | null
  /** Equipment of free weight exercises, null for the others. */
  tool: Tool | null
  /** With dumbbells, whether the logged load is a single one or the sum of the two. */
  dumbbellLoad: 'one' | 'both'
  /** One side at a time: load and reps refer to one side. */
  oneSide: boolean
  /** A position is held, as in a plank: only time counts, without reps. */
  timeOnly: boolean
  /** Share of body weight lifted in each rep, from 0 to 1. Zero if it does not count. */
  bodyShare: number
  /** How the machine is set up for this exercise. */
  settings: Setting[]
  muscles: MuscleTarget[]
  notes: string
}

/** "reps": reps are counted. "time": the set lasts a fixed time. */
export type Mode = 'reps' | 'time'

export type PlannedSet = {
  /** Reps or seconds, depending on the exercise's mode. */
  target: number
  /** Top of the rep range, if "target" is only its bottom. */
  targetMax?: number
  /** In kg. Zero if not needed. */
  load: number
}

type Prescription = {
  exerciseId: string
  mode: Mode
  /** In timed exercises, asks how many reps were done. */
  askReps: boolean
  /** Rests in seconds. */
  restBetweenSets: number
  restAfter: number
}

export type PlanItem = Prescription & {
  id: string
  sets: PlannedSet[]
  /** How many warm-up sets to do first. Missing if there are none. */
  warmup?: number
}

export type Plan = Stored & { name: string; items: PlanItem[] }

/** Weekly sets chosen for a muscle, instead of the standard ones. */
export type MuscleGoal = Stored & { id: MuscleId; sets: number }

/** Body weight on a given day. The id is the date, like "2027-01-31". */
export type Weighing = Stored & { kg: number }

export type MeasureId = 'height' | 'waist'

/** Body measurement, the last one entered. */
export type Measure = Stored & { id: MeasureId; cm: number }

export type LoggedSet = PlannedSet & {
  /** Values achieved. Null until the set is done. */
  result: { reps: number | null; seconds: number | null; load: number } | null
}

/** Name, machine and muscles are copied, so the history does not change if the exercise is edited. */
export type WorkoutEntry = Prescription & {
  id: string
  /** Plan item it comes from. Missing in workouts logged before it existed. */
  itemId?: string
  exerciseName: string
  machineId: string | null
  muscles: MuscleTarget[]
  sets: LoggedSet[]
  /** Warm-up sets, true when done. Reps and load derive from the first set and do not go into the history. */
  warmup?: boolean[]
  /** The remaining sets moved to another exercise. */
  cutShort?: boolean
  /** Exercise it took the place of, as it was before. Present only while the workout is in progress. */
  replaces?: WorkoutEntry
}

export type Countdown = { startedAt: number; endsAt: number }

/** State of a workout in progress. Saved at every step, to resume if the app closes. */
export type Session = {
  /** Exercise shown. Null if the list is empty. */
  entryId: string | null
  /** Exercise whose turn it is, even while looking at another one. */
  activeId: string | null
  /** Rest in progress, after the given set. The index is -1 after the warm-up. */
  rest: (Countdown & { stoppedAt: number | null; set: { entryId: string; index: number } }) | null
  /** Timed set started, with the load chosen beforehand. */
  timer: (Countdown & { load: number }) | null
  /** Timed set finished, waiting for its reps. */
  timed: { seconds: number; load: number } | null
}

export type Workout = Stored & {
  planId: string | null
  name: string
  startedAt: number
  finishedAt: number | null
  /** Present only while the workout is in progress. */
  session?: Session
  entries: WorkoutEntry[]
}
