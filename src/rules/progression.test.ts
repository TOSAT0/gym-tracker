import { describe, expect, it } from 'vitest'
import { exercises, machines } from '../data/fixtures'
import type { LoggedSet, PlanItem, WorkoutEntry } from '../data/types'
import { newEntry } from '../data/workouts'
import { type HistoryPoint, maxLoad } from './history'
import { adviseLoad, increase, splitLoad } from './progression'

const exerciseOf = (id: string) => exercises.find((exercise) => exercise.id === id)!
const machineOf = (id: string) => machines.find((machine) => machine.id === exerciseOf(id).machineId)

/** Exercise, bottom and top of the range, load. */
const ROWS: [string, number, number, number][] = [
  ['bench-press', 6, 8, 45],
  ['chest-press', 8, 10, 50],
  ['machine-fly', 10, 13, 20],
  ['cable-fly', 10, 13, 11.25],
  ['dumbbell-curl', 8, 12, 12],
  ['leg-press', 8, 10, 100],
  ['cable-crunch', 10, 13, 0],
]

const items = ROWS.map(
  ([exerciseId, target, targetMax, load]): PlanItem => ({ id: exerciseId, exerciseId, mode: 'reps', askReps: false, restBetweenSets: 90, restAfter: 120, sets: Array.from({ length: 3 }, () => ({ target, targetMax, load })) }),
)

/** Exercise with the reps done in each set. */
function entryOf(id: string, reps: number[], load?: number): WorkoutEntry {
  const entry = newEntry(items.find(({ exerciseId }) => exerciseId === id)!, exerciseOf(id))
  const planned = entry.sets[0]!
  return { ...entry, sets: reps.map((count) => ({ ...planned, result: { reps: count, seconds: null, load: load ?? planned.load } })) }
}

const point = (sets: LoggedSet[]): HistoryPoint => ({ workoutId: 'w', date: 0, sets, maxLoad: maxLoad(sets)! })

const advise = (entry: WorkoutEntry, before: HistoryPoint[] = []) => adviseLoad(entry, before, exerciseOf(entry.exerciseId), machineOf(entry.exerciseId))

describe('next load', () => {
  it('suggests a load each kind of equipment allows', () => {
    const found = items
      .filter(({ sets }) => sets[0]!.load > 0)
      .map(({ exerciseId, sets }) => {
        const { target, targetMax, load } = sets[0]!
        const next = increase(load, targetMax! - target, exerciseOf(exerciseId), machineOf(exerciseId))
        return `${exerciseOf(exerciseId).name}: ${load} > ${next.load}, at ${Math.max(targetMax!, target + next.cost)}`
      })
    expect(found).toMatchInlineSnapshot(`
      [
        "Bench press: 45 > 47.5, at 8",
        "Chest press: 50 > 52.5, at 10",
        "Machine fly: 20 > 21.5, at 13",
        "Cable fly: 11.25 > 12, at 13",
        "Dumbbell curl: 12 > 14, at 15",
        "Leg press: 100 > 105, at 10",
      ]
    `)
  })

  it('splits the load of a weight stack', () => {
    const cables = machineOf('cable-crunch')
    expect(splitLoad(6.25, cables)).toEqual({ position: 5, extra: 1.25 })
    expect(splitLoad(7.5, cables)).toEqual({ position: 7.5, extra: 0 })
    expect(splitLoad(13, cables)).toEqual({ position: 10, extra: 3 })
    expect(splitLoad(50, machineOf('bench-press'))).toBeNull()
  })
})

describe('advice on the load', () => {
  const bench = 'chest-press'

  it('goes up when every set reaches the top', () => {
    expect(advise(entryOf(bench, [10, 10, 10]))).toEqual({ kind: 'up', changes: [{ from: 50, to: 52.5 }] })
    expect(advise(entryOf(bench, [10, 10, 9]))).toBeNull()
  })

  it('does not go up if a set is missing', () => {
    const entry = entryOf(bench, [10, 10, 10])
    entry.sets[2] = { ...entry.sets[2]!, result: null }
    expect(advise(entry)).toBeNull()
  })

  it('treats a single number as the goal', () => {
    const entry = entryOf(bench, [10, 10, 10])
    const single = { ...entry, sets: entry.sets.map(({ load, result }) => ({ target: 10, load, result })) }
    expect(advise(single)).toEqual({ kind: 'up', changes: [{ from: 50, to: 52.5 }] })
  })

  it('asks for a few more reps if the jump is large', () => {
    expect(advise(entryOf('dumbbell-curl', [12, 12]))).toEqual({ kind: 'wait', changes: [], next: { load: 14, reps: 15 } })
    expect(advise(entryOf('dumbbell-curl', [15, 15]))).toEqual({ kind: 'up', changes: [{ from: 12, to: 14 }] })
  })

  it('brings the load used into the plan', () => {
    expect(advise(entryOf(bench, [8, 8, 8], 52.5))).toEqual({ kind: 'used', changes: [{ from: 50, to: 52.5 }] })
    expect(advise(entryOf('cable-crunch', [10, 10, 10], 20))).toEqual({ kind: 'used', changes: [{ from: 0, to: 20 }] })
  })

  it('goes down after two times below the minimum', () => {
    const low = entryOf(bench, [7, 6, 6])
    expect(advise(low)).toBeNull()
    expect(advise(low, [point(low.sets)])).toEqual({ kind: 'down', changes: [{ from: 50, to: 47.5 }] })
    expect(advise(low, [point(entryOf(bench, [10, 10, 10], 45).sets), point(low.sets)])).toEqual({ kind: 'down', changes: [{ from: 50, to: 45 }] })
  })

  it('adds the first extra load to bodyweight, suggests nothing without a load', () => {
    const pullUps = { ...entryOf(bench, [10, 10, 10], 0), exerciseId: 'pull-ups' }
    pullUps.sets = pullUps.sets.map((set) => ({ ...set, load: 0 }))
    expect(advise(pullUps)).toEqual({ kind: 'up', changes: [{ from: 0, to: 2.5 }] })
    expect(advise({ ...pullUps, exerciseId: bench })).toBeNull()
  })
})
