import type { Exercise, Measure, MeasureId, Weighing } from '../data/types'

const DAY = 24 * 60 * 60 * 1000

export const WEIGHT_RANGE = { min: 20, max: 300 }

export const MEASURE_RANGE: Record<MeasureId, { min: number; max: number }> = { height: { min: 100, max: 250 }, waist: { min: 40, max: 200 } }

const pad = (value: number) => String(value).padStart(2, '0')

/** Day of a weigh-in, like "2027-01-31": only one a day. */
export function dayOf(time: number): string {
  const date = new Date(time)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Noon of that day, so that daylight saving does not shift the date. */
export const timeOf = (day: string) => new Date(`${day}T12:00:00`).getTime()

export type WeightPoint = {
  day: string
  time: number
  kg: number
  /** Average of the weigh-ins in the seven days ending with this one. */
  average: number
}

const round = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits

/** Weigh-ins from the oldest, with the weekly average. */
export function weightPoints(weighings: Weighing[]): WeightPoint[] {
  const sorted = weighings.map(({ id, kg }) => ({ day: id, time: timeOf(id), kg })).toSorted((a, b) => a.time - b.time)
  return sorted.map((point) => {
    const week = sorted.filter(({ time }) => time <= point.time && time > point.time - 6.5 * DAY)
    return { ...point, average: round(week.reduce((sum, { kg }) => sum + kg, 0) / week.length, 1) }
  })
}

/** Average weight on a given date. Before the first weigh-in, that one counts. Null if there are none. */
export function weightAt(points: WeightPoint[], time: number): number | null {
  const day = dayOf(time)
  return (points.findLast((point) => point.day <= day) ?? points[0])?.average ?? null
}

/** Share of body weight lifted in a push-up (Suprak 2011). */
export const PUSH_UP_SHARE = 0.72

export const bodyShare = (exercise?: Pick<Exercise, 'bodyShare'>) => exercise?.bodyShare || null

/** How much body weight an exercise lifts on a given date. Undefined if unknown. */
export function bodyLoadOf(weighings: Weighing[], exercise?: Pick<Exercise, 'bodyShare'>): ((time: number) => number) | undefined {
  const share = bodyShare(exercise)
  const points = weightPoints(weighings)
  return share === null || points.length === 0 ? undefined : (time) => bodyLoad(weightAt(points, time)!, share)
}

export const bodyLoad = (weight: number, share: number) => round(weight * share, 1)

/** Weight in kg divided by height in metres squared. */
export const bodyMassIndex = (kg: number, height: number) => round(kg / (height / 100) ** 2, 1)

export const waistToHeight = (waist: number, height: number) => round(waist / height, 2)

export const measured = (measures: Measure[], id: MeasureId) => measures.find((measure) => measure.id === id)?.cm ?? null

/** From zero, meaning not entered yet, the buttons start from a plausible value. */
const nextFrom = (start: number, step: number) => (value: number, direction: 1 | -1) => (value === 0 ? start : Math.round((value + direction * step) * 10) / 10)

export const nextWeight = nextFrom(70, 0.1)
export const nextHeight = nextFrom(170, 1)
export const nextWaist = nextFrom(80, 1)
