import type { PlanItem } from '../data/types'
import { WARMUP_REPS, warmupRest } from './warmup'

const SECONDS_PER_REP = 4
/** Time to reach the machine and set it up. */
const SETUP_SECONDS = 60

/** Estimated duration in seconds. There is no rest after the last exercise. */
export function estimateDuration(items: PlanItem[]): number {
  return items.reduce((total, item, index) => {
    const work = item.sets.reduce(
      (sum, set) => sum + (item.mode === 'time' ? set.target : ((set.target + (set.targetMax ?? set.target)) / 2) * SECONDS_PER_REP),
      0,
    )
    const rests = Math.max(0, item.sets.length - 1) * item.restBetweenSets
    const warmup = item.mode === 'reps' ? (item.warmup ?? 0) * (WARMUP_REPS * SECONDS_PER_REP + warmupRest(item)) : 0
    const after = index < items.length - 1 ? item.restAfter : 0
    return total + SETUP_SECONDS + warmup + work + rests + after
  }, 0)
}
