import { describe, expect, it } from 'vitest'
import { newEntry } from '../data/workouts'
import type { Exercise, Machine, PlanItem, Workout, WorkoutEntry } from '../data/types'
import { estimateDuration } from './duration'
import { completeSet, endRest, finish, pendingSet, sessionOf } from './session'
import { completeWarmup, lastWarmup, pendingWarmup, reopenWarmup, skipWarmup, warmupSets } from './warmup'

const machine = (loadStep: number) => ({ loadStep }) as Machine
const bench = { id: 'bench', name: 'Bench', equipment: 'machine', machineId: 'm', muscles: [] as Exercise['muscles'] } as Exercise
const item: PlanItem = { id: 'i', exerciseId: 'bench', mode: 'reps', askReps: false, restBetweenSets: 165, restAfter: 180, warmup: 2, sets: [{ target: 8, load: 50 }, { target: 8, load: 50 }] }
const workout = (...entries: WorkoutEntry[]) => ({ id: 'w', planId: null, name: 'Push', startedAt: 0, finishedAt: null, createdAt: 0, updatedAt: 0, deletedAt: null, entries }) as Workout
const loads = (count: number, load: number, exercise?: Exercise, on?: Machine) => warmupSets(count, load, exercise, on).map((set) => set.load)

describe('warm-up loads', () => {
  it('follows the percentages by number of sets', () => {
    expect([0, 1, 2, 3].map((count) => loads(count, 50, bench, machine(2.5)))).toEqual([[], [40], [20, 40], [20, 30, 40]])
  })

  it('rounds to the closest load the machine allows, never to zero', () => {
    expect(loads(3, 47.5, bench, machine(5))).toEqual([20, 30, 40])
    expect(loads(2, 6.25, bench, machine(2.5))).toEqual([2.5, 5])
    expect(loads(2, 5, bench, machine(5))).toEqual([5, 5])
  })

  it('with dumbbells it uses weights that exist', () => {
    const dumbbells = { tool: 'dumbbells', dumbbellLoad: 'one' } as Exercise
    expect(loads(2, 14, dumbbells)).toEqual([6, 12])
  })

  it('without a working load it does not invent a weight', () => {
    expect(loads(2, 0, bench, machine(5))).toEqual([0, 0])
  })
})

describe('warm-up in a workout', () => {
  const start = workout(newEntry(item, bench))
  const id = start.entries[0]!.id
  const entry = (current: Workout) => current.entries[0]!

  it('starts only where a load makes sense', () => {
    expect(entry(start).warmup).toEqual([false, false])
    expect(newEntry(item, { ...bench, equipment: 'bodyweight' }).warmup).toBeUndefined()
    expect(newEntry({ ...item, mode: 'time' }, bench).warmup).toBeUndefined()
  })

  it('goes in order, with a short rest, without touching the real sets', () => {
    const first = completeWarmup(start, id, 1000)
    expect(entry(first).warmup).toEqual([true, false])
    expect(sessionOf(first).rest).toMatchObject({ startedAt: 1000, endsAt: 61_000 })
    const done = completeWarmup(endRest(first), id, 70_000)
    expect(pendingWarmup(entry(done))).toBe(-1)
    expect(pendingSet(entry(done))).toBe(0)
    expect(sessionOf(endRest(done))).toMatchObject({ rest: null, entryId: id, activeId: id })
  })

  it('reopens only the last one done, until the first set starts', () => {
    const done = completeWarmup(completeWarmup(start, id, 0), id, 1)
    expect(entry(reopenWarmup(done, id)).warmup).toEqual([true, false])
    const working = completeSet(done, id, 0, { reps: 8, seconds: null, load: 50 }, 2)
    expect(lastWarmup(entry(working))).toBe(-1)
    expect(reopenWarmup(working, id)).toBe(working)
  })

  it('can be skipped, ending its rest too', () => {
    const skipped = skipWarmup(completeWarmup(start, id, 0), id)
    expect(entry(skipped).warmup).toBeUndefined()
    expect(sessionOf(skipped).rest).toBeNull()
  })

  it('adds no sets to the history', () => {
    const done = completeWarmup(completeWarmup(start, id, 0), id, 1)
    expect(finish(done, 10).entries[0]!.sets.every(({ result }) => result === null)).toBe(true)
  })

  it('lengthens the estimated duration', () => {
    const plain = { ...item }
    delete plain.warmup
    expect(estimateDuration([item]) - estimateDuration([plain])).toBe(2 * (24 + 60))
  })
})
