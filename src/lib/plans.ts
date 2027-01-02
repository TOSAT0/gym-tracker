import type { Draft } from '../data/db'
import type { Exercise, LoggedSet, Mode, Plan, PlanItem, PlannedSet } from '../data/types'
import type { Measure } from '../rules/history'
import { formatClock, formatDecimal } from './text'

export type PlanDraft = Draft<Plan>

type Target = Pick<PlannedSet, 'target' | 'targetMax'>

/** Starting values of a set. */
export const DEFAULT_TARGET: Record<Mode, Target> = { reps: { target: 8, targetMax: 10 }, time: { target: 45 } }

const CARDIO_SECONDS = 15 * 60

export function newItem({ id, equipment, timeOnly }: Exercise): PlanItem {
  const cardio = equipment === 'cardio'
  const set: PlannedSet = { ...(cardio ? { target: CARDIO_SECONDS } : DEFAULT_TARGET[timeOnly ? 'time' : 'reps']), load: 0 }
  return {
    id: crypto.randomUUID(),
    exerciseId: id,
    mode: cardio || timeOnly ? 'time' : 'reps',
    askReps: false,
    restBetweenSets: 90,
    restAfter: 120,
    sets: cardio ? [set] : [set, { ...set }, { ...set }],
  }
}

/** Switches to time an exercise that can only be timed. Seconds already chosen are kept. */
export const toTimeOnly = (item: PlanItem): PlanItem => ({
  ...item,
  mode: 'time',
  askReps: false,
  sets: item.mode === 'time' ? item.sets : item.sets.map(({ load }) => ({ ...DEFAULT_TARGET.time, load })),
})

export function copyPlan({ name, items }: Plan): PlanDraft {
  return { name: `${name}, copy`, items: items.map((item) => ({ ...item, id: crypto.randomUUID() })) }
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  const moved = items[from]
  return moved === undefined ? items : items.toSpliced(from, 1).toSpliced(to, 0, moved)
}

/** Step of the buttons for durations: the longer the time, the larger the step. */
export const timeStep = (seconds: number) => (seconds < 60 ? 5 : seconds < 300 ? 15 : 60)

/** A single value if all sets are the same. */
const compact = (values: string[], separator: string) => (new Set(values).size === 1 ? values[0]! : values.join(separator))

/** Reps of a set: a number or a range, like 6-10. */
export const formatReps = ({ target, targetMax }: PlannedSet) => (targetMax === undefined || targetMax <= target ? String(target) : `${target}-${targetMax}`)

/** A set in short, like "10 x 50". If done it shows the values achieved, otherwise the planned ones. */
export function setText({ mode }: { mode: Mode }, set: LoggedSet, unit = false): string {
  const { result } = set
  const load = result?.load ?? set.load
  const reps = result ? result.reps : mode === 'reps' ? formatReps(set) : null
  const amount = mode === 'time' ? formatClock(result?.seconds ?? set.target) : String(reps ?? '')
  const kg = load > 0 ? ` x ${formatDecimal(load)}${unit ? ' kg' : ''}` : mode === 'reps' ? ' reps' : ''
  return `${amount}${kg}${mode === 'time' && reps ? `, ${reps} reps` : ''}`
}

/** Sets done in one line, like "8, 8, 7 x 50 kg". */
export function doneSummary(entry: { mode: Mode }, sets: LoggedSet[]): string {
  const loads = new Set(sets.map(({ result }) => result?.load))
  if (entry.mode === 'time' || loads.size !== 1) return sets.map((set) => setText(entry, set, true)).join(', ')
  const load = [...loads][0] ?? 0
  return `${sets.map(({ result }) => result?.reps).join(', ')}${load > 0 ? ` x ${formatDecimal(load)} kg` : ' reps'}`
}

const RANGE_WIDTH = 2

/** Switches between a number and a range. The single number is the goal, so it is the top of the range. */
export function withRange(sets: PlannedSet[], range: boolean): PlannedSet[] {
  return sets.map(({ targetMax, ...set }) => {
    if (!range) return { ...set, target: targetMax ?? set.target }
    return targetMax === undefined ? { ...set, target: Math.max(1, set.target - RANGE_WIDTH), targetMax: Math.max(2, set.target) } : { ...set, targetMax }
  })
}

/** Range with its bottom below its top: the value that was not typed moves. */
export function orderedRange({ target, targetMax = target }: PlannedSet, written: 'min' | 'max'): Target {
  if (target < targetMax) return { target, targetMax }
  return written === 'min' ? { target, targetMax: target + RANGE_WIDTH } : { target: Math.max(1, targetMax - RANGE_WIDTH), targetMax }
}

export function targetSummary({ mode, sets }: PlanItem): string {
  if (mode === 'time') return compact(sets.map(({ target }) => formatClock(target)), ', ')
  return `${compact(sets.map(formatReps), ', ')} reps`
}

/** Empty if no set has a load. */
export function loadSummary({ sets }: PlanItem): string {
  if (sets.every(({ load }) => load === 0)) return ''
  return `${compact(sets.map(({ load }) => formatDecimal(load)), ' / ')} kg`
}

export function planSummary(count: number, seconds: number): string {
  if (count === 0) return 'No exercises'
  const minutes = Math.max(5, Math.round(seconds / 300) * 5)
  return `${count} ${count === 1 ? 'exercise' : 'exercises'}, about ${minutes} minutes`
}

/** Sentence shown before deleting exercises used in some plan. */
export function usedInPlans(plans: Plan[], exerciseIds: string[]): string {
  const names = plans.filter(({ items }) => items.some(({ exerciseId }) => exerciseIds.includes(exerciseId))).map(({ name }) => name)
  return names.length === 0 ? '' : `It will also disappear from these plans: ${names.join(', ')}.`
}

/** Top value of a workout, like "60 kg", "1:15" or "12 reps". */
export const formatBest = (value: number, measure: Measure) => (measure === 'seconds' ? formatClock(value) : `${formatDecimal(value)} ${measure === 'load' ? 'kg' : 'reps'}`)
