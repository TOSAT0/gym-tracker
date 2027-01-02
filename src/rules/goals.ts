import type { MuscleId } from '../data/muscles'
import type { ActivationLevel, MuscleGoal } from '../data/types'

/**
 * Sets a week, counted as in SET_WEIGHT.
 * 10 is the general reference (ACSM 2026). Triceps and calves respond better to more sets (Baz-Valle 2022, Kassiano 2024).
 * Delts add up three parts trained by different exercises. 5 is an estimate for muscles without studies on the number of sets:
 * at that level each set gives the best return (Pelland 2025).
 */
export const STANDARD_GOALS: Record<MuscleId, number> = {
  chest: 10,
  lats: 10,
  teresMajor: 10,
  traps: 10,
  rhomboids: 10,
  lowerBack: 5,
  delts: 15,
  rotatorCuff: 5,
  biceps: 10,
  brachialis: 10,
  triceps: 12,
  forearms: 5,
  quads: 10,
  hamstrings: 10,
  glutes: 10,
  adductors: 5,
  calves: 12,
  abs: 5,
  obliques: 5,
}

export type Goals = Record<MuscleId, number>

/** Standard goals, replaced by the ones chosen by the user. */
export const goalsFrom = (chosen: MuscleGoal[]): Goals => ({ ...STANDARD_GOALS, ...Object.fromEntries(chosen.map(({ id, sets }) => [id, sets])) })

export function goalLevel(sets: number, goal: number): ActivationLevel {
  return sets >= goal ? 'high' : sets >= goal / 2 ? 'medium' : 'low'
}
