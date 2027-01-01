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

it('sposta un esercizio in avanti e indietro', () => {
  expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd'])
  expect(moveItem(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c'])
})

it('propone il tempo per il cardio e le ripetizioni per il resto', () => {
  expect(newItem(exercise('cardio'))).toMatchObject({ mode: 'time', sets: [{ target: 900, load: 0 }] })
  expect(newItem(exercise('bodyweight'))).toMatchObject({ mode: 'reps', sets: [{ target: 8, targetMax: 10 }, {}, {}] })
})

it('copia una scheda senza condividere gli id degli esercizi', () => {
  const original = plan([item([[10, 20]])])
  const copy = copyPlan(original)
  expect(copy).toMatchObject({ name: 'Push, copia', items: [{ sets: [{ target: 10, load: 20 }] }] })
  expect(copy.id).toBeUndefined()
  expect(copy.items[0]!.id).not.toBe(original.items[0]!.id)
})

describe('riassunti', () => {
  it('riporta le serie una volta sola se sono uguali', () => {
    expect(targetSummary(item([[10, 0], [10, 0]]))).toBe('10 rip.')
    expect(targetSummary(item([[10, 0], [8, 0]]))).toBe('10, 8 rip.')
    expect(targetSummary(item([[60, 0], [90, 0]], 'time'))).toBe('1:00, 1:30')
  })

  it('mostra gli intervalli di ripetizioni', () => {
    const single = item([[6, 0], [6, 0]])
    const ranged = { ...single, sets: withRange(single.sets, true) }
    expect(targetSummary(ranged)).toBe('4-6 rip.')
    expect(withRange(ranged.sets, false)).toEqual(single.sets)
  })

  it('tiene il minimo sotto il massimo', () => {
    expect(orderedRange({ target: 8, targetMax: 10, load: 0 }, 'min')).toEqual({ target: 8, targetMax: 10 })
    expect(orderedRange({ target: 12, targetMax: 10, load: 0 }, 'min')).toEqual({ target: 12, targetMax: 14 })
    expect(orderedRange({ target: 8, targetMax: 6, load: 0 }, 'max')).toEqual({ target: 4, targetMax: 6 })
  })

  it('mostra i carichi solo se ci sono', () => {
    expect(loadSummary(item([[10, 0], [8, 0]]))).toBe('')
    expect(loadSummary(item([[10, 20], [8, 22.5]]))).toBe('20 / 22,5 kg')
  })

  it('arrotonda la durata a cinque minuti', () => {
    expect(planSummary(0, 0)).toBe('Nessun esercizio')
    expect(planSummary(1, 100)).toBe('1 esercizio, circa 5 minuti')
    expect(planSummary(10, 5000)).toBe('10 esercizi, circa 85 minuti')
  })

  it('elenca le schede che usano un esercizio', () => {
    expect(usedInPlans([plan([item([[10, 0]])])], ['x'])).toContain('Push')
    expect(usedInPlans([plan([])], ['x'])).toBe('')
  })
})
