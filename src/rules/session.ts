import type { LoggedSet, Mode, PlannedSet, Session, Workout, WorkoutEntry } from '../data/types'

export type Result = NonNullable<LoggedSet['result']>

const IDLE = { rest: null, timer: null, timed: null }

/** State of the workout. Completes the one saved by earlier versions, which lacked the current exercise and the set of the rest. */
export function sessionOf({ session, entries }: Workout): Session {
  const entryId = session?.entryId ?? entries[0]?.id ?? null
  return { ...IDLE, ...session, entryId, activeId: session?.activeId ?? entryId, rest: session?.rest?.set ? session.rest : null }
}

const entryOf = ({ entries }: Workout, entryId: string | null) => entries.find(({ id }) => id === entryId) ?? entries[0]

/** Exercise shown. */
export const currentEntry = (workout: Workout) => entryOf(workout, sessionOf(workout).entryId)

/** Exercise whose turn it is. */
export const activeEntry = (workout: Workout) => entryOf(workout, sessionOf(workout).activeId)

/** First set to do, or -1 if all are done. */
export const pendingSet = ({ sets }: WorkoutEntry) => sets.findIndex(({ result }) => result === null)

export const doneCount = (sets: LoggedSet[]) => sets.filter(({ result }) => result !== null).length

/** First exercise with sets to do, from the given one and wrapping around. */
export function nextEntry({ entries }: Workout, fromId: string): WorkoutEntry | undefined {
  const from = Math.max(0, entries.findIndex(({ id }) => id === fromId))
  return [...entries.slice(from), ...entries.slice(0, from)].find((entry) => pendingSet(entry) >= 0)
}

const withSession = (workout: Workout, part: Partial<Session>): Workout => ({ ...workout, session: { ...sessionOf(workout), ...part } })

const withEntry = (workout: Workout, entryId: string, change: (entry: WorkoutEntry) => WorkoutEntry): Workout => ({
  ...workout,
  entries: workout.entries.map((entry) => (entry.id === entryId ? change(entry) : entry)),
})

/** Corrects the result of a set without touching the rest in progress. */
export function setResult(workout: Workout, entryId: string, index: number, result: Result): Workout {
  return withEntry(workout, entryId, (entry) => ({ ...entry, sets: entry.sets.map((set, i) => (i === index ? { ...set, result } : set)) }))
}

/** Logs a set and starts the rest from the given time. The exercise shown changes only at the end of the rest. */
export function completeSet(workout: Workout, entryId: string, index: number, result: Result, at: number): Workout {
  const entry = workout.entries.find(({ id }) => id === entryId)
  if (!entry || entry.sets[index]?.result !== null) return workout
  const done = setResult(workout, entryId, index, result)
  const next = nextEntry(done, entryId)
  const seconds = !next ? 0 : next.id === entryId ? entry.restBetweenSets : entry.restAfter
  const activeId = next?.id ?? entryId
  const resting = withSession(done, { ...IDLE, activeId, rest: { startedAt: at, endsAt: at + seconds * 1000, stoppedAt: null, set: { entryId, index } } })
  return seconds > 0 ? resting : endRest(resting)
}

/** Ends the rest. Moves to the exercise whose turn it is, unless another one is being viewed. */
export function endRest(workout: Workout): Workout {
  const { rest, entryId, activeId } = sessionOf(workout)
  return rest ? withSession(workout, { rest: null, entryId: entryId === rest.set.entryId ? activeId : entryId }) : workout
}

/** Stops the rest, or resumes it from where it was. */
export function toggleRest(workout: Workout, now: number): Workout {
  const { rest } = sessionOf(workout)
  if (!rest) return workout
  if (rest.stoppedAt === null) return rest.endsAt > now ? withSession(workout, { rest: { ...rest, stoppedAt: now } }) : workout
  const delay = now - rest.stoppedAt
  return withSession(workout, { rest: { ...rest, startedAt: rest.startedAt + delay, endsAt: rest.endsAt + delay, stoppedAt: null } })
}

/** Views an exercise without changing whose turn it is. */
export const viewEntry = (workout: Workout, entryId: string) => withSession(workout, { entryId })

/** Moves to another exercise. A rest already started goes on. If there are no sets to do, it only shows it. */
export function chooseEntry(workout: Workout, entryId: string): Workout {
  const entry = workout.entries.find(({ id }) => id === entryId)
  return entry && pendingSet(entry) >= 0 ? withSession(workout, { entryId, activeId: entryId, timer: null, timed: null }) : viewEntry(workout, entryId)
}

/** Starts the next set of an exercise, skipping the rest. */
export const takeEntry = (workout: Workout, entryId: string) => withSession(workout, { ...IDLE, entryId, activeId: entryId })

/** Puts a set back among those to do and ends the rest. */
export const reopenSet = (workout: Workout, entryId: string, index: number) =>
  takeEntry(withEntry(workout, entryId, (entry) => ({ ...entry, sets: entry.sets.map((set, i) => (i === index ? { ...set, result: null } : set)) })), entryId)

export const startTimer = (workout: Workout, entryId: string, seconds: number, load: number, now: number) =>
  withSession(workout, { ...IDLE, activeId: entryId, timer: { startedAt: now, endsAt: now + seconds * 1000, load } })

/** Ends the timed set, stopped early or completed. If its reps are needed, it waits for them. */
export function stopTimer(workout: Workout, now: number): Workout {
  const { timer } = sessionOf(workout)
  const entry = activeEntry(workout)
  if (!timer || !entry) return workout
  const at = Math.min(now, timer.endsAt)
  const seconds = Math.max(1, Math.round((at - timer.startedAt) / 1000))
  if (entry.askReps) return withSession(workout, { timer: null, timed: { seconds, load: timer.load } })
  return completeSet(workout, entry.id, pendingSet(entry), { reps: null, seconds, load: timer.load }, at)
}

/** Adds an exercise after the one shown and moves to it. */
export function addEntry(workout: Workout, entry: WorkoutEntry): Workout {
  const position = workout.entries.findIndex(({ id }) => id === sessionOf(workout).entryId) + 1
  return chooseEntry({ ...workout, entries: workout.entries.toSpliced(position, 0, entry) }, entry.id)
}

/** Adds a set equal to the last one. It is next if the exercise had just been finished. */
export function addSet(workout: Workout, entryId: string): Workout {
  const added = withEntry(workout, entryId, (entry) => ({ ...entry, sets: [...entry.sets, { ...entry.sets.at(-1)!, result: null }] }))
  const active = activeEntry(workout)
  const justFinished = sessionOf(workout).rest?.set.entryId === entryId || !active || pendingSet(active) < 0
  return justFinished ? withSession(added, { activeId: entryId }) : added
}

/** Removes a set. The last one left cannot be removed. */
export function removeSet(workout: Workout, entryId: string, index: number): Workout {
  const entry = workout.entries.find(({ id }) => id === entryId)
  if (!entry || entry.sets.length < 2 || !entry.sets[index]) return workout
  const removed = withEntry(workout, entryId, ({ sets, ...rest }) => ({ ...rest, sets: sets.toSpliced(index, 1) }))
  const { rest, activeId } = sessionOf(workout)
  const next = nextEntry(removed, activeId ?? entryId)
  const session = { activeId: next?.id ?? activeId }
  if (rest?.set.entryId !== entryId || rest.set.index < index) return withSession(removed, session)
  if (rest.set.index === index) return withSession(removed, { ...session, rest: null })
  return withSession(removed, { ...session, rest: { ...rest, set: { entryId, index: rest.set.index - 1 } } })
}

/** Switches between reps and time, for all sets. */
export const setMode = (workout: Workout, entryId: string, mode: Mode, target: Pick<PlannedSet, 'target' | 'targetMax'>) =>
  withEntry(workout, entryId, (entry) => ({ ...entry, mode, askReps: false, sets: entry.sets.map(({ load }) => ({ ...target, load, result: null })) }))

/** Copy of an exercise without an optional field. */
export function without(entry: WorkoutEntry, key: 'replaces' | 'cutShort' | 'warmup'): WorkoutEntry {
  const copy = { ...entry }
  delete copy[key]
  return copy
}

const FORGOTTEN_AFTER = 60 * 60 * 1000

/** Ends the workout. If it was left open for long, the time of the last change counts. */
export function finish(workout: Workout, now: number): Workout {
  const entries = workout.entries.map((entry) => without(entry, 'replaces'))
  const finished = { ...workout, entries, finishedAt: now - workout.updatedAt > FORGOTTEN_AFTER ? workout.updatedAt : now }
  delete finished.session
  return finished
}

/**
 * Values suggested for a set to do. The load follows the one used in the previous sets, if the plan had it equal.
 * The reps of a range and a missing load come from the last time.
 */
export function suggest(entry: WorkoutEntry, index: number, last: LoggedSet[]): { amount: number; load: number } {
  const set = entry.sets[index]!
  const before = entry.sets.slice(0, index).findLast(({ result, load }) => result !== null && load === set.load)
  const previous = (last[index] ?? last.at(-1))?.result
  const load = before?.result?.load ?? (set.load || previous?.load || 0)
  const inRange = previous?.reps && previous.load === load && previous.reps >= set.target && previous.reps <= maxReps(set)
  return { amount: entry.mode === 'reps' && inRange ? previous.reps! : set.target, load }
}

const maxReps = ({ target, targetMax }: PlannedSet) => targetMax ?? target

/** Date of the last finished workout of each plan. */
export function lastDoneByPlan(workouts: Workout[]): Map<string, number> {
  const dates = new Map<string, number>()
  for (const { planId, startedAt, finishedAt } of workouts) {
    if (planId && finishedAt !== null) dates.set(planId, Math.max(startedAt, dates.get(planId) ?? 0))
  }
  return dates
}
