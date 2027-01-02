import { headIds, type MuscleId } from '../data/muscles'
import type { ActivationLevel, MuscleTarget } from '../data/types'

export const LEVELS: ActivationLevel[] = ['low', 'medium', 'high']

export const LEVEL_NAMES: Record<ActivationLevel, string> = { low: 'Low', medium: 'Medium', high: 'High' }

/** From the highest level to the lowest. */
export const byLevel = <T,>(levelOf: (item: T) => ActivationLevel) => (a: T, b: T) => LEVELS.indexOf(levelOf(b)) - LEVELS.indexOf(levelOf(a))

/** Muscles from the most to the least activated. */
export const byActivation = (muscles: MuscleTarget[]) => muscles.toSorted(byLevel(topLevel))

type HeadLevels = Partial<Record<string, ActivationLevel>>

export function makeTarget(muscle: MuscleId, level: ActivationLevel | HeadLevels): MuscleTarget {
  return { muscle, level } as MuscleTarget
}

/** Level of each part involved. Empty if the muscle has no parts. */
export function headLevels({ muscle, level }: MuscleTarget): HeadLevels {
  if (typeof level !== 'string') return level
  return Object.fromEntries(headIds(muscle).map((head) => [head, level]))
}

export function topLevel({ level }: MuscleTarget): ActivationLevel {
  if (typeof level === 'string') return level
  const used = Object.values(level)
  return LEVELS.findLast((candidate) => used.includes(candidate)) ?? 'low'
}

/** Changes the level of a part, or turns it off with null. At least one part always stays on. */
export function setLevel(target: MuscleTarget, head: string, level: ActivationLevel | null): MuscleTarget {
  const levels = { ...headLevels(target) }
  if (level) levels[head] = level
  else delete levels[head]
  const used = Object.values(levels)
  if (used.length === 0) return target
  const uniform = used.length === headIds(target.muscle).length && used.every((other) => other === used[0])
  return makeTarget(target.muscle, uniform && used[0] ? used[0] : levels)
}
