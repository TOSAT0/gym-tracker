import type { Exercise, LoggedSet, Machine, PlannedSet, WorkoutEntry } from '../data/types'
import type { HistoryPoint } from './history'
import { nextLoad } from './loads'

/** Pesi che si possono aggiungere a un pacco pesi, in kg. */
const EXTRAS = [1, 1.25, 1.5, 2, 2.5, 3]

/** Di quanto deve salire il carico, in percentuale, per perdere circa una ripetizione. */
const PERCENT_PER_REP = 2.5

const MAX_PERCENT = 10

/** Minimo sotto l'obiettivo, quando c'è un numero solo. */
const SINGLE_WIDTH = 2

const round = (value: number) => Math.round(value * 10000) / 10000

const percent = (from: number, to: number) => round((to / from - 1) * 100)

const repsLost = (from: number, to: number) => Math.round(round(percent(from, to) / PERCENT_PER_REP))

/** Minimo e massimo di una serie. Un numero solo è l'obiettivo, quindi il massimo. */
export const repRange = ({ target, targetMax }: PlannedSet) => (targetMax === undefined ? { min: Math.max(1, target - SINGLE_WIDTH), max: target } : { min: target, max: targetMax })

/** Posizione del pacco pesi e peso aggiunto a mano. Null se il carico non si ottiene così. */
export function splitLoad(load: number, machine?: Machine): { position: number; extra: number } | null {
  if (machine?.loadType !== 'stack') return null
  for (let position = Math.floor(round(load / machine.loadStep)) * machine.loadStep; position >= 0; position -= machine.loadStep) {
    const extra = round(load - position)
    if (extra === 0 || EXTRAS.includes(extra)) return { position, extra }
    if (extra > EXTRAS.at(-1)!) return null
  }
  return null
}

export type Increase = { load: number; /** Ripetizioni che si perdono circa con il nuovo carico. */ cost: number }

/** Prossimo carico da usare: il più alto che costa al massimo quanto è largo l'intervallo. */
export function increase(load: number, width: number, exercise?: Exercise, machine?: Machine): Increase {
  const at = (next: number) => ({ load: next, cost: load > 0 ? repsLost(load, next) : 0 })
  const limit = Math.min(width * PERCENT_PER_REP, MAX_PERCENT)
  const first = nextLoad(load, 1, exercise, machine)
  if (load === 0) return at(first)
  let best = first
  for (let next = first; percent(load, next) <= limit; next = nextLoad(next, 1, exercise, machine)) best = next
  if (repsLost(load, best) <= width && percent(load, best) <= MAX_PERCENT) return at(best)
  if (machine?.loadType !== 'stack') return at(first)

  const below = Math.floor(round(load / machine.loadStep)) * machine.loadStep
  const withExtra = [below, below - machine.loadStep]
    .filter((position) => position > 0)
    .flatMap((position) => EXTRAS.map((extra) => round(position + extra)))
    .filter((next) => next > load && next < first)
    .toSorted((a, b) => a - b)
  const light = withExtra.findLast((next) => repsLost(load, next) <= width && percent(load, next) <= MAX_PERCENT)
  return at(light ?? withExtra[0] ?? first)
}

export type LoadChange = { from: number; to: number }

export type Advice = {
  /** "up": è ora di salire. "down": meglio scendere. "used": è stato usato un carico diverso dalla scheda. "wait": manca qualche ripetizione. */
  kind: 'up' | 'down' | 'used' | 'wait'
  /** Carichi da cambiare nella scheda. */
  changes: LoadChange[]
  /** Con "wait", a quale carico si passerà e con quante ripetizioni. */
  next?: { load: number; reps: number }
}

export type NextStep = {
  from: number
  to: number
  /** Ripetizioni fatte e da fare, serie per serie. */
  reps: number[]
  goals: number[]
  missing: number
}

/** Quanto manca al prossimo aumento, partendo dalle serie dell'ultima volta. Null se il carico cambiava da una serie all'altra o manca. */
export function nextStep(sets: LoggedSet[], exercise?: Exercise, machine?: Machine): NextStep | null {
  const done = sets.filter(isDone)
  if (done.length === 0 || !sameLoad(done) || done.some(({ result }) => result.reps === null || result.seconds !== null)) return null
  const from = done[0]!.result.load
  if (from === 0 && exercise?.equipment !== 'bodyweight') return null
  const ranges = done.map(repRange)
  const next = increase(from, Math.min(...ranges.map(({ min, max }) => max - min)), exercise, machine)
  const reps = done.map(({ result }) => result.reps!)
  const goals = ranges.map(({ min, max }) => Math.max(max, min + next.cost))
  return { from, to: next.load, reps, goals, missing: goals.reduce((sum, goal, i) => sum + Math.max(0, goal - reps[i]!), 0) }
}

type Done = LoggedSet & { result: NonNullable<LoggedSet['result']> }

const isDone = (set: LoggedSet): set is Done => set.result !== null

const sameLoad = (sets: Done[]) => sets.every(({ result }) => result.load === sets[0]!.result.load)

/** Carichi usati al posto di quelli previsti. Se cambiavano da una serie all'altra conta solo un carico che mancava. */
function usedChanges(groups: Done[][]): LoadChange[] {
  return groups.flatMap((sets) => {
    const from = sets[0]!.load
    const to = sets.at(-1)!.result.load
    return to !== from && to > 0 && (from === 0 || sameLoad(sets)) ? [{ from, to }] : []
  })
}

/**
 * Consiglio sul carico per la volta dopo. Sale quando tutte le serie arrivano al massimo dell'intervallo,
 * o a qualche ripetizione in più se il salto è grande. Scende se la prima serie resta sotto il minimo per due volte di fila.
 * "before" è lo storico dell'esercizio prima di questo allenamento, dal più vecchio.
 */
export function adviseLoad(entry: WorkoutEntry, before: HistoryPoint[], exercise?: Exercise, machine?: Machine): Advice | null {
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
    const next = increase(load, Math.min(...ranges.map(({ min, max }) => max - min)), exercise, machine)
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

  const canRise = done.length === entry.sets.length && steps.every(({ load, onTop }) => onTop && (load > 0 || exercise?.equipment === 'bodyweight'))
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
