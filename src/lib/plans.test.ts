import { describe, expect, it } from 'vitest'
import type { Exercise, Plan, PlanItem } from '../data/types'
import { copyPlan, loadSummary, moveItem, newItem, orderedRange, planSummary, targetSummary, usedInPlans, withRange } from './plans'

const exercise = (equipment: Exercise['equipment']) => ({ id: 'x', equipment }) as Exercise

const item = (sets: [number, number][], mode: PlanItem['mode'] = 'reps'): PlanItem => ({
  ...newItem(exercise('machine')),
  mode,
  sets: sets.map(([target, load]) => ({ target, load })),
})

const plan = (items: PlanItem[]): Plan => ({ id: 'p', name: 'Push', items, createdAt: 1, updatedAt: 1, deletedAt: null })

it('moves an exercise forwards and backwards', () => {
  expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd'])
  expect(moveItem(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c'])
})

it('suggests time for cardio and reps for the rest', () => {
  expect(newItem(exercise('cardio'))).toMatchObject({ mode: 'time', sets: [{ target: 900, load: 0 }] })
  expect(newItem(exercise('bodyweight'))).toMatchObject({ mode: 'reps', sets: [{ target: 8, targetMax: 10 }, {}, {}] })
})

it('copies a plan without sharing the ids of its exercises', () => {
  const original = plan([item([[10, 20]])])
  const copy = copyPlan(original)
  expect(copy).toMatchObject({ name: 'Push, copy', items: [{ sets: [{ target: 10, load: 20 }] }] })
  expect(copy.id).toBeUndefined()
  expect(copy.items[0]!.id).not.toBe(original.items[0]!.id)
})

describe('summaries', () => {
  it('shows the sets once if they are equal', () => {
    expect(targetSummary(item([[10, 0], [10, 0]]))).toBe('10 reps')
    expect(targetSummary(item([[10, 0], [8, 0]]))).toBe('10, 8 reps')
    expect(targetSummary(item([[60, 0], [90, 0]], 'time'))).toBe('1:00, 1:30')
  })

  it('shows rep ranges', () => {
    const single = item([[6, 0], [6, 0]])
    const ranged = { ...single, sets: withRange(single.sets, true) }
    expect(targetSummary(ranged)).toBe('4-6 reps')
    expect(withRange(ranged.sets, false)).toEqual(single.sets)
  })

  it('keeps the minimum below the maximum', () => {
    expect(orderedRange({ target: 8, targetMax: 10, load: 0 }, 'min')).toEqual({ target: 8, targetMax: 10 })
    expect(orderedRange({ target: 12, targetMax: 10, load: 0 }, 'min')).toEqual({ target: 12, targetMax: 14 })
    expect(orderedRange({ target: 8, targetMax: 6, load: 0 }, 'max')).toEqual({ target: 4, targetMax: 6 })
  })

  it('shows loads only if there are any', () => {
    expect(loadSummary(item([[10, 0], [8, 0]]))).toBe('')
    expect(loadSummary(item([[10, 20], [8, 22.5]]))).toBe('20 / 22.5 kg')
  })

  it('rounds the duration to five minutes', () => {
    expect(planSummary(0, 0)).toBe('No exercises')
    expect(planSummary(1, 100)).toBe('1 exercise, about 5 minutes')
    expect(planSummary(10, 5000)).toBe('10 exercises, about 85 minutes')
  })

  it('lists the plans that use an exercise', () => {
    expect(usedInPlans([plan([item([[10, 0]])])], ['x'])).toContain('Push')
    expect(usedInPlans([plan([])], ['x'])).toBe('')
  })
})
