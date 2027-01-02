import type { Exercise, LoggedSet, Machine, PlannedSet, WorkoutEntry } from '../data/types'
import type { HistoryPoint } from './history'
import { nextLoad } from './loads'

/** Weights that can be added to a stack, in kg. */
const EXTRAS = [1, 1.25, 1.5, 2, 2.5, 3]

/** How much the load has to go up, in percent, to lose about one rep. */
const PERCENT_PER_REP = 2.5

const MAX_PERCENT = 10

/** Minimum below the goal, when there is a single number. */
const SINGLE_WIDTH = 2

const round = (value: number) => Math.round(value * 10000) / 10000

const percent = (from: number, to: number) => round((to / from - 1) * 100)

const repsLost = (from: number, to: number) => Math.round(round(percent(from, to) / PERCENT_PER_REP))

/** Bottom and top of a set. A single number is the goal, so it is the top. */
export const repRange = ({ target, targetMax }: PlannedSet) => (targetMax === undefined ? { min: Math.max(1, target - SINGLE_WIDTH), max: target } : { min: target, max: targetMax })

/** Stack position and add-on weight. Null if the load cannot be made this way. */
export function splitLoad(load: number, machine?: Machine): { position: number; extra: number } | null {
  if (machine?.loadType !== 'stack') return null
  for (let position = Math.floor(round(load / machine.loadStep)) * machine.loadStep; position >= 0; position -= machine.loadStep) {
    const extra = round(load - position)
    if (extra === 0 || EXTRAS.includes(extra)) return { position, extra }
    if (extra > EXTRAS.at(-1)!) return null
  }
  return null
}

export type Increase = { load: number; /** Reps lost, roughly, with the new load. */ cost: number }

/**
 * Next load to use: the highest one that costs at most the width of the range.
 * "body" is the share of body weight lifted with the load: the higher it is, the less the jump matters.
 */
export function increase(load: number, width: number, exercise?: Exercise, machine?: Machine, body = 0): Increase {
  const lost = (next: number) => repsLost(body + load, body + next)
  const jump = (next: number) => percent(body + load, body + next)
  const at = (next: number) => ({ load: next, cost: load > 0 ? lost(next) : 0 })
  const limit = Math.min(width * PERCENT_PER_REP, MAX_PERCENT)
  const first = nextLoad(load, 1, exercise, machine)
  if (load === 0) return at(first)
  let best = first
  for (let next = first; jump(next) <= limit; next = nextLoad(next, 1, exercise, machine)) best = next
  if (lost(best) <= width && jump(best) <= MAX_PERCENT) return at(best)
  if (machine?.loadType !== 'stack') return at(first)

  const below = Math.floor(round(load / machine.loadStep)) * machine.loadStep
  const withExtra = [below, below - machine.loadStep]
    .filter((position) => position > 0)
    .flatMap((position) => EXTRAS.map((extra) => round(position + extra)))
    .filter((next) => next > load && next < first)
    .toSorted((a, b) => a - b)
  const light = withExtra.findLast((next) => lost(next) <= width && jump(next) <= MAX_PERCENT)
  return at(light ?? withExtra[0] ?? first)
}

export type LoadChange = { from: number; to: number }

export type Advice = {
  /** "up": time to go up. "down": better go down. "used": a load other than the planned one was used. "wait": some reps are missing. */
  kind: 'up' | 'down' | 'used' | 'wait'
  /** Loads to change in the plan. */
  changes: LoadChange[]
  /** With "wait", the next load and the reps needed to get there. */
  next?: { load: number; reps: number }
}

export type NextStep = {
  from: number
  to: number
  /** Reps done and to do, set by set. */
  reps: number[]
  goals: number[]
  missing: number
}

/** How far the next increase is, from the last time's sets. Null if the load changed between sets or is missing. */
export function nextStep(sets: LoggedSet[], exercise?: Exercise, machine?: Machine, body = 0): NextStep | null {
  const done = sets.filter(isDone)
  if (done.length === 0 || !sameLoad(done) || done.some(({ result }) => result.reps === null || result.seconds !== null)) return null
  const from = done[0]!.result.load
  if (from === 0 && exercise?.equipment !== 'bodyweight') return null
  const ranges = done.map(repRange)
  const next = increase(from, Math.min(...ranges.map(({ min, max }) => max - min)), exercise, machine, body)
  const reps = done.map(({ result }) => result.reps!)
  const goals = ranges.map(({ min, max }) => Math.max(max, min + next.cost))
  return { from, to: next.load, reps, goals, missing: goals.reduce((sum, goal, i) => sum + Math.max(0, goal - reps[i]!), 0) }
}

type Done = LoggedSet & { result: NonNullable<LoggedSet['result']> }

const isDone = (set: LoggedSet): set is Done => set.result !== null

const sameLoad = (sets: Done[]) => sets.every(({ result }) => result.load === sets[0]!.result.load)

/** Loads used instead of the planned ones. If they changed between sets, only a missing load counts. */
function usedChanges(groups: Done[][]): LoadChange[] {
  return groups.flatMap((sets) => {
    const from = sets[0]!.load
    const to = sets.at(-1)!.result.load
    return to !== from && to > 0 && (from === 0 || sameLoad(sets)) ? [{ from, to }] : []
  })
}

/**
 * Advice on the load for the next time. It goes up when every set reaches the top of the range,
 * or a few reps more if the jump is large. It goes down if the first set is below the minimum twice in a row.
 * "before" is the exercise's history before this workout, oldest first.
 */
export function adviseLoad(entry: WorkoutEntry, before: HistoryPoint[], exercise?: Exercise, machine?: Machine, body = 0): Advice | null {
  const done = entry.sets.filter(isDone)
  if (done.length === 0) return null
  const groups = [...new Set(done.map(({ load }) => load))].map((load) => done.filter((set) => set.load === load))
  const used = usedChanges(groups)
  const other: Advice | null = used.length > 0 ? { kind: 'used', changes: used } : null
  if (entry.mode === 'time' || exercise?.equipment === 'cardio') return other

  const steps = groups.map((sets) => {
    const from = sets[0]!.load
    const load = Math.min(...sets.map(({ result }) => result.load))
    const ranges = sets.map(repRange)
    const next = increase(load, Math.min(...ranges.map(({ min, max }) => max - min)), exercise, machine, body)
    const goals = ranges.map(({ min, max }) => Math.max(max, min + next.cost))
    return {
      from,
      load,
      next,
      goal: Math.max(...goals),
      onTop: sets.every(({ result }, i) => result.reps! >= ranges[i]!.max),
      ready: sets.every(({ result }, i) => result.reps! >= goals[i]!),
    }
  })

  const canRise = !entry.cutShort && done.length === entry.sets.length && steps.every(({ load, onTop }) => onTop && (load > 0 || exercise?.equipment === 'bodyweight'))
  if (canRise && steps.every(({ ready }) => ready)) {
    const changes = steps.map(({ from, next }) => ({ from, to: next.load })).filter(({ from, to }) => from !== to)
    return changes.length > 0 ? { kind: 'up', changes } : null
  }
  if (canRise) {
    const { next, goal } = steps.find(({ ready }) => !ready)!
    return { kind: 'wait', changes: used, next: { load: next.load, reps: goal } }
  }

  const first = done[0]!
  const previous = before.at(-1)?.sets[0]?.result
  const { min } = repRange(first)
  const { load } = first.result
  if (load > 0 && sameLoad(done) && first.result.reps! < min && previous?.load === load && previous.reps !== null && previous.reps < min) {
    const to = before.findLast(({ maxLoad }) => maxLoad < load && maxLoad > 0)?.maxLoad ?? nextLoad(load, -1, exercise, machine)
    const changes = groups.map((sets) => ({ from: sets[0]!.load, to })).filter(({ from }) => from !== to)
    if (to > 0 && changes.length > 0) return { kind: 'down', changes }
  }
  return other
}
