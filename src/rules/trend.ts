import type { Exercise, Machine } from '../data/types'
import type { HistoryPoint } from './history'
import { nextStep, repRange } from './progression'

export type RepsPoint = {
  key: string
  date: number
  load: number
  /** The load changed between sets: "load" is the highest. */
  mixed: boolean
  reps: number[]
  total: number
  /** Total reps needed to move to the next load. */
  goal: number
  reached: boolean
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

export function repsPoints(points: HistoryPoint[], exercise?: Exercise, machine?: Machine, bodyAt: (time: number) => number = () => 0): RepsPoint[] {
  return points.map(({ workoutId, date, sets, maxLoad }) => {
    const reps = sets.map(({ result }) => result?.reps ?? 0)
    const goals = nextStep(sets, exercise, machine, bodyAt(date))?.goals ?? sets.map((set) => repRange(set).max)
    return { key: workoutId, date, load: maxLoad, mixed: sets.some(({ result }) => result?.load !== maxLoad), reps, total: sum(reps), goal: sum(goals), reached: reps.every((value, i) => value >= goals[i]!) }
  })
}

/** Consecutive workouts with the same load. */
export function groupByLoad<T extends { load: number }>(points: T[]): { load: number; start: number; points: T[] }[] {
  const groups: { load: number; start: number; points: T[] }[] = []
  for (const [index, point] of points.entries()) {
    const last = groups.at(-1)
    if (last?.load === point.load) last.points.push(point)
    else groups.push({ load: point.load, start: index, points: [point] })
  }
  return groups
}

/**
 * Estimated maximum load for a single rep, with Epley's formula. The best set counts.
 * "body" is the share of body weight to add to the load.
 */
export function estimatedMax({ sets }: HistoryPoint, body = 0): number {
  const estimates = sets.map(({ result }) => (!result?.reps ? 0 : (body + result.load) * (result.reps === 1 ? 1 : 1 + result.reps / 30)))
  return Math.round(Math.max(...estimates) * 10) / 10
}

/** Total kilos lifted: load, plus any share of body weight, times reps, adding up the sets. */
export const totalVolume = ({ sets }: HistoryPoint, body = 0) => Math.round(sum(sets.map(({ result }) => (body + (result?.load ?? 0)) * (result?.reps ?? 0))))
