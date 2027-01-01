import type { MuscleId } from '../data/muscles'
import type { ActivationLevel, MuscleTarget, WorkoutEntry } from '../data/types'
import { headLevels, makeTarget, topLevel } from './activation'

/** Quanto vale una serie per un muscolo, secondo il livello di attivazione. */
export const SET_WEIGHT: Record<ActivationLevel, number> = { high: 1, medium: 0.5, low: 0.25 }

export type MuscleSets = { muscle: MuscleId; sets: number; heads: Record<string, number> }

/** Serie svolte per muscolo, dal più allenato. Un muscolo con più fasci accesi conta una volta, al livello più alto. */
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

/** Colore in proporzione al muscolo più allenato. */
export function shareLevel(sets: number, most: number): ActivationLevel {
  const share = sets / most
  return share >= 2 / 3 ? 'high' : share >= 1 / 3 ? 'medium' : 'low'
}

/** Muscoli da colorare sulla figura secondo le serie svolte. Il fascio più allenato prende il colore del suo muscolo. */
export function trainedTargets(totals: MuscleSets[]): MuscleTarget[] {
  const most = Math.max(...totals.map(({ sets }) => sets))
  return totals.map(({ muscle, sets, heads }) => {
    const mostHead = Math.max(...Object.values(heads))
    const levels = Object.entries(heads).map(([head, count]) => [head, shareLevel((sets * count) / mostHead, most)])
    return makeTarget(muscle, levels.length > 0 ? Object.fromEntries(levels) : shareLevel(sets, most))
  })
}
