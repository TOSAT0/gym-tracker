import type { MuscleId } from '../data/muscles'
import type { ActivationLevel, MuscleTarget, WorkoutEntry } from '../data/types'
import { headLevels, makeTarget, topLevel } from './activation'

/** How much a set counts for a muscle, by activation level. */
export const SET_WEIGHT: Record<ActivationLevel, number> = { high: 1, medium: 0.5, low: 0.25 }

export type MuscleSets = { muscle: MuscleId; sets: number; heads: Record<string, number> }

/** Sets done per muscle, from the most trained. A muscle with several active parts counts once, at its highest level. */
export function setsPerMuscle(entries: Pick<WorkoutEntry, 'muscles' | 'sets'>[]): MuscleSets[] {
  const totals = new Map<MuscleId, MuscleSets>()
  for (const entry of entries) {
    const done = entry.sets.filter((set) => set.result !== null).length
    if (done === 0) continue
    for (const target of entry.muscles) {
      const total = totals.get(target.muscle) ?? { muscle: target.muscle, sets: 0, heads: {} }
      total.sets += done * SET_WEIGHT[topLevel(target)]
      for (const [head, level] of Object.entries(headLevels(target))) {
        if (level) total.heads[head] = (total.heads[head] ?? 0) + done * SET_WEIGHT[level]
      }
      totals.set(target.muscle, total)
    }
  }
  return [...totals.values()].sort((a, b) => b.sets - a.sets)
}

/** Colour in proportion to the most trained muscle. */
export function shareLevel(sets: number, most: number): ActivationLevel {
  const share = sets / most
  return share >= 2 / 3 ? 'high' : share >= 1 / 3 ? 'medium' : 'low'
}

/** Lighter where there are more sets, compared with the most trained muscle. */
export function shade(sets: number, most: number): string {
  const at = Math.round((200 * sets) / most)
  return at <= 100 ? `color-mix(in srgb, var(--accent) ${at}%, var(--shade-low))` : `color-mix(in srgb, var(--shade-high) ${at - 100}%, var(--accent))`
}

/** Muscles to colour on the figure by sets done. The most trained part takes its muscle's colour. */
export function trainedTargets(totals: MuscleSets[]): MuscleTarget[] {
  const most = Math.max(...totals.map(({ sets }) => sets))
  return totals.map(({ muscle, sets, heads }) => {
    const mostHead = Math.max(...Object.values(heads))
    const levels = Object.entries(heads).map(([head, count]) => [head, shareLevel((sets * count) / mostHead, most)])
    return makeTarget(muscle, levels.length > 0 ? Object.fromEntries(levels) : shareLevel(sets, most))
  })
}
