import type { Draft } from '../data/db'
import type { Exercise, LoggedSet, Mode, Plan, PlanItem, PlannedSet } from '../data/types'
import type { Measure } from '../rules/history'
import { formatClock, formatDecimal } from './text'

export type PlanDraft = Draft<Plan>

type Target = Pick<PlannedSet, 'target' | 'targetMax'>

/** Valori di partenza di una serie. */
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

/** Passa a tempo un esercizio che si misura solo così. I secondi già scelti restano. */
export const toTimeOnly = (item: PlanItem): PlanItem => ({
  ...item,
  mode: 'time',
  askReps: false,
  sets: item.mode === 'time' ? item.sets : item.sets.map(({ load }) => ({ ...DEFAULT_TARGET.time, load })),
})

export function copyPlan({ name, items }: Plan): PlanDraft {
  return { name: `${name}, copia`, items: items.map((item) => ({ ...item, id: crypto.randomUUID() })) }
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  const moved = items[from]
  return moved === undefined ? items : items.toSpliced(from, 1).toSpliced(to, 0, moved)
}

/** Passo dei pulsanti per le durate: più lungo è il tempo, più è ampio. */
export const timeStep = (seconds: number) => (seconds < 60 ? 5 : seconds < 300 ? 15 : 60)

/** Un solo valore se le serie sono tutte uguali. */
const compact = (values: string[], separator: string) => (new Set(values).size === 1 ? values[0]! : values.join(separator))

/** Ripetizioni di una serie: un numero o un intervallo, come 6-10. */
export const formatReps = ({ target, targetMax }: PlannedSet) => (targetMax === undefined || targetMax <= target ? String(target) : `${target}-${targetMax}`)

/** Una serie in breve, come "10 x 50". Se è fatta valgono i valori ottenuti, altrimenti quelli previsti. */
export function setText({ mode }: { mode: Mode }, set: LoggedSet, unit = false): string {
  const { result } = set
  const load = result?.load ?? set.load
  const reps = result ? result.reps : mode === 'reps' ? formatReps(set) : null
  const amount = mode === 'time' ? formatClock(result?.seconds ?? set.target) : String(reps ?? '')
  const kg = load > 0 ? ` x ${formatDecimal(load)}${unit ? ' kg' : ''}` : mode === 'reps' ? ' rip.' : ''
  return `${amount}${kg}${mode === 'time' && reps ? `, ${reps} rip.` : ''}`
}

/** Le serie fatte in una riga, come "8, 8, 7 x 50 kg". */
export function doneSummary(entry: { mode: Mode }, sets: LoggedSet[]): string {
  const loads = new Set(sets.map(({ result }) => result?.load))
  if (entry.mode === 'time' || loads.size !== 1) return sets.map((set) => setText(entry, set, true)).join(', ')
  const load = [...loads][0] ?? 0
  return `${sets.map(({ result }) => result?.reps).join(', ')}${load > 0 ? ` x ${formatDecimal(load)} kg` : ' rip.'}`
}

const RANGE_WIDTH = 2

/** Passa da un numero a un intervallo e viceversa. Il numero singolo è l'obiettivo, quindi il massimo dell'intervallo. */
export function withRange(sets: PlannedSet[], range: boolean): PlannedSet[] {
  return sets.map(({ targetMax, ...set }) => {
    if (!range) return { ...set, target: targetMax ?? set.target }
    return targetMax === undefined ? { ...set, target: Math.max(1, set.target - RANGE_WIDTH), targetMax: Math.max(2, set.target) } : { ...set, targetMax }
  })
}

/** Intervallo con il minimo sotto il massimo: si sposta il valore che non è stato scritto. */
export function orderedRange({ target, targetMax = target }: PlannedSet, written: 'min' | 'max'): Target {
  if (target < targetMax) return { target, targetMax }
  return written === 'min' ? { target, targetMax: target + RANGE_WIDTH } : { target: Math.max(1, targetMax - RANGE_WIDTH), targetMax }
}

export function targetSummary({ mode, sets }: PlanItem): string {
  if (mode === 'time') return compact(sets.map(({ target }) => formatClock(target)), ', ')
  return `${compact(sets.map(formatReps), ', ')} rip.`
}

/** Vuoto se nessuna serie ha un carico. */
export function loadSummary({ sets }: PlanItem): string {
  if (sets.every(({ load }) => load === 0)) return ''
  return `${compact(sets.map(({ load }) => formatDecimal(load)), ' / ')} kg`
}

export function planSummary(count: number, seconds: number): string {
  if (count === 0) return 'Nessun esercizio'
  const minutes = Math.max(5, Math.round(seconds / 300) * 5)
  return `${count} ${count === 1 ? 'esercizio' : 'esercizi'}, circa ${minutes} minuti`
}

/** Frase da mostrare prima di eliminare esercizi che compaiono in qualche scheda. */
export function usedInPlans(plans: Plan[], exerciseIds: string[]): string {
  const names = plans.filter(({ items }) => items.some(({ exerciseId }) => exerciseIds.includes(exerciseId))).map(({ name }) => name)
  return names.length === 0 ? '' : `Sparirà anche dalle schede: ${names.join(', ')}.`
}

/** Valore più alto di un allenamento, come "60 kg", "1:15" o "12 rip.". */
export const formatBest = (value: number, measure: Measure) => (measure === 'seconds' ? formatClock(value) : `${formatDecimal(value)} ${measure === 'load' ? 'kg' : 'rip.'}`)
