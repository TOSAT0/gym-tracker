import type { PlanItem } from '../data/types'

const SECONDS_PER_REP = 4
/** Tempo per raggiungere la macchina e regolarla. */
const SETUP_SECONDS = 60

/** Durata stimata in secondi. Dopo l'ultimo esercizio non c'è pausa. */
export function estimateDuration(items: PlanItem[]): number {
  return items.reduce((total, item, index) => {
    const work = item.sets.reduce(
      (sum, set) => sum + (item.mode === 'time' ? set.target : ((set.target + (set.targetMax ?? set.target)) / 2) * SECONDS_PER_REP),
      0,
    )
    const rests = Math.max(0, item.sets.length - 1) * item.restBetweenSets
    const after = index < items.length - 1 ? item.restAfter : 0
    return total + SETUP_SECONDS + work + rests + after
  }, 0)
}
