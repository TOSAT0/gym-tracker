import { expect, it } from 'vitest'
import type { Exercise, Weighing } from '../data/types'
import { bodyLoad, bodyMassIndex, bodyShare, dayOf, PUSH_UP_SHARE, timeOf, waistToHeight, weightAt, weightPoints } from './body'
import type { HistoryPoint } from './history'
import { nextStep } from './progression'
import { estimatedMax, totalVolume } from './trend'

const weighing = (id: string, kg: number): Weighing => ({ id, kg, createdAt: 0, updatedAt: 0, deletedAt: null })
const points = weightPoints([weighing('2026-10-28', 75), weighing('2026-10-20', 77), weighing('2026-10-26', 76), weighing('2026-10-27', 76.4)])

it('sorts the weigh-ins and averages seven days, even across a clock change', () => {
  expect(points.map(({ day, average }) => [day, average])).toEqual([
    ['2026-10-20', 77],
    ['2026-10-26', 76.5],
    ['2026-10-27', 76.2],
    ['2026-10-28', 75.8],
  ])
  expect(dayOf(timeOf('2026-10-25'))).toBe('2026-10-25')
})

it('uses the weight of that day, or the first weigh-in for earlier days', () => {
  const at = (day: string) => weightAt(points, new Date(`${day}T07:00:00`).getTime())
  expect([at('2026-01-01'), at('2026-10-24'), at('2026-10-26'), at('2027-01-01')]).toEqual([77, 77, 76.5, 75.8])
  expect(weightAt([], 0)).toBeNull()
})

it('calculates the indices', () => {
  expect(bodyMassIndex(75.3, 178)).toBe(23.8)
  expect(waistToHeight(82, 178)).toBe(0.46)
})

it('adds body weight to the extra load', () => {
  const point = { sets: [{ target: 8, load: 7.5, result: { reps: 8, seconds: null, load: 7.5 } }] } as HistoryPoint
  expect(estimatedMax(point, 75.3)).toBe(104.9)
  expect(totalVolume(point, 75.3)).toBe(662)
  expect(bodyLoad(75, bodyShare({ bodyShare: PUSH_UP_SHARE })!)).toBe(54)
  expect(bodyShare({ bodyShare: 0 })).toBeNull()
})

it('measures the jump against the total weight', () => {
  const sets = [8, 8].map((reps) => ({ target: 6, targetMax: 8, load: 7.5, result: { reps, seconds: null, load: 7.5 } }))
  const pullUps = { equipment: 'bodyweight' } as Exercise
  expect(nextStep(sets, pullUps, undefined, 75.3)).toMatchObject({ to: 10, goals: [8, 8], missing: 0 })
  expect(nextStep(sets, pullUps)!.missing).toBeGreaterThan(0)
})
