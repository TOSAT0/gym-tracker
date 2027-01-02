import type { Workout } from '../data/types'
import type { MuscleId } from '../data/muscles'
import { type MuscleSets, setsPerMuscle } from './muscleSets'

export const PERIODS = [7, 30, 90, 365] as const

export type Period = (typeof PERIODS)[number]

export const DAY = 24 * 60 * 60 * 1000

export const inPeriod = (workouts: Workout[], period: Period, now: number) => workouts.filter(({ startedAt }) => startedAt > now - period * DAY)

/** Weeks to average over: those of the period, or fewer if the first workouts are more recent. */
export function weeksIn(workouts: Workout[], period: Period, now: number): number {
  const first = Math.min(now, ...workouts.map(({ startedAt }) => startedAt))
  return Math.max(1, Math.min(period, Math.ceil((now - first) / DAY)) / 7)
}

const round = (value: number) => Math.round(value * 10) / 10

/** Sets a week for each muscle, on average. */
export const weeklySets = (workouts: Workout[], weeks: number): MuscleSets[] =>
  setsPerMuscle(workouts.flatMap(({ entries }) => entries)).map((total) => ({ ...total, sets: round(total.sets / weeks) }))

export const setsFor = (muscle: MuscleId, entries: Workout['entries']) => setsPerMuscle(entries).find((total) => total.muscle === muscle)?.sets ?? 0

/** Sets needed in a chart column to meet the weekly goal. Null if the columns are days. */
export function barGoal(goal: number, period: Period): number | null {
  if (period === 7) return null
  return period === 365 ? Math.round((goal * 365) / 12 / 7) : goal
}

export type Bar = { start: number; sets: number }

/** Start of each chart column: days for a week, months for a year, weeks for the other periods. */
function barStarts(period: Period, now: number): number[] {
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const [year, month, day] = [today.getFullYear(), today.getMonth(), today.getDate()]
  if (period === 7) return Array.from({ length: 7 }, (_, i) => new Date(year, month, day - 6 + i).getTime())
  if (period === 365) return Array.from({ length: 12 }, (_, i) => new Date(year, month - 11 + i, 1).getTime())
  const monday = day - ((today.getDay() + 6) % 7)
  const weeks = period === 30 ? 5 : 13
  return Array.from({ length: weeks }, (_, i) => new Date(year, month, monday - 7 * (weeks - 1 - i)).getTime())
}

/** Sets of a muscle over time, from the oldest column. */
export function muscleBars(workouts: Workout[], muscle: MuscleId, period: Period, now: number): Bar[] {
  const starts = barStarts(period, now)
  return starts.map((start, i) => {
    const end = starts[i + 1] ?? Infinity
    return { start, sets: setsFor(muscle, workouts.filter(({ startedAt }) => startedAt >= start && startedAt < end).flatMap(({ entries }) => entries)) }
  })
}
