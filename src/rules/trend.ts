import type { Exercise, Machine } from '../data/types'
import type { HistoryPoint } from './history'
import { nextStep, repRange } from './progression'

export type RepsPoint = {
  key: string
  date: number
  load: number
  /** Il carico cambiava da una serie all'altra: "load" è il più alto. */
  mixed: boolean
  reps: number[]
  total: number
  /** Ripetizioni da fare in tutto per passare al carico successivo. */
  goal: number
  reached: boolean
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

export function repsPoints(points: HistoryPoint[], exercise?: Exercise, machine?: Machine): RepsPoint[] {
  return points.map(({ workoutId, date, sets, maxLoad }) => {
    const reps = sets.map(({ result }) => result?.reps ?? 0)
    const goals = nextStep(sets, exercise, machine)?.goals ?? sets.map((set) => repRange(set).max)
    return { key: workoutId, date, load: maxLoad, mixed: sets.some(({ result }) => result?.load !== maxLoad), reps, total: sum(reps), goal: sum(goals), reached: reps.every((value, i) => value >= goals[i]!) }
  })
}

/** Allenamenti di fila con lo stesso carico. */
export function groupByLoad<T extends { load: number }>(points: T[]): { load: number; start: number; points: T[] }[] {
  const groups: { load: number; start: number; points: T[] }[] = []
  for (const [index, point] of points.entries()) {
    const last = groups.at(-1)
    if (last?.load === point.load) last.points.push(point)
    else groups.push({ load: point.load, start: index, points: [point] })
  }
  return groups
}

/** Carico massimo stimato per una ripetizione sola, con la formula di Epley. Vale la serie migliore. */
export function estimatedMax({ sets }: HistoryPoint): number {
  const estimates = sets.map(({ result }) => (!result?.reps ? 0 : result.reps === 1 ? result.load : result.load * (1 + result.reps / 30)))
  return Math.round(Math.max(...estimates) * 10) / 10
}

/** Chili sollevati in tutto: carico per ripetizioni, sommando le serie. */
export const totalVolume = ({ sets }: HistoryPoint) => Math.round(sum(sets.map(({ result }) => (result?.load ?? 0) * (result?.reps ?? 0))))
