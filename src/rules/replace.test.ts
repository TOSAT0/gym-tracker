import { describe, expect, it } from 'vitest'
import { exercises } from '../data/fixtures'
import type { LoggedSet, PlanItem, Workout } from '../data/types'
import { newEntry, startWorkout } from '../data/workouts'
import { newItem } from '../lib/plans'
import { adviseLoad } from './progression'
import { alternatives, replaceEntry, replacement, undoReplace } from './replace'
import { activeEntry, completeSet, endRest, finish, sessionOf, startTimer } from './session'

const exerciseOf = (id: string) => exercises.find((exercise) => exercise.id === id)!

const item = (exerciseId: string, load: number): PlanItem => ({ ...newItem(exerciseOf(exerciseId)), id: exerciseId, restBetweenSets: 75, restAfter: 150, sets: [0, 1, 2].map(() => ({ target: 10, targetMax: 13, load })) })

const FLY = 'machine-fly'
const OTHER = 'cable-fly'

const plan = { id: 'push', name: 'Push', items: [item(FLY, 20), item('chest-press', 50)], createdAt: 0, updatedAt: 0, deletedAt: null }
const start: Workout = { ...startWorkout(plan, exercises, 0), id: 'w', createdAt: 0, updatedAt: 0, deletedAt: null }
const first = start.entries[0]!
const last: LoggedSet[] = [12, 11].map((reps) => ({ target: 8, targetMax: 12, load: 30, result: { reps, seconds: null, load: 35 } }))
const swap = (workout: Workout, id = OTHER, sets = last) => {
  const entry = activeEntry(workout)!
  return replaceEntry(workout, entry.id, replacement(entry, exerciseOf(id), newItem(exerciseOf(id)), sets))
}
const reps = { reps: 13, seconds: null, load: 20 }

describe('similar exercises', () => {
  it('puts the same work first and leaves out those already planned', () => {
    const { others } = alternatives(first, start, exercises)
    expect(others[0]!.id).toBe(OTHER)
    expect(others.map(({ id }) => id)).not.toContain('chest-press')
    expect(others.every(({ muscles }) => muscles.some(({ muscle }) => muscle === 'chest'))).toBe(true)
  })

  it('keeps those on the same machine apart', () => {
    const entry = newEntry(item('bar-pushdown', 20), exerciseOf('bar-pushdown'))
    const { others, sameMachine } = alternatives(entry, { ...start, entries: [entry] }, exercises)
    expect(sameMachine[0]!.id).toBe('rope-pushdown')
    expect(others.some(({ machineId }) => machineId === entry.machineId)).toBe(false)
  })
})

describe('replacement', () => {
  it('takes the whole place if no sets are done, with the goal and load of the last time', () => {
    const next = swap(start)
    expect(next.entries).toHaveLength(2)
    expect(next.entries[0]).toMatchObject({ exerciseId: OTHER, restBetweenSets: 75, restAfter: 150 })
    expect(next.entries[0]!.sets).toEqual(Array.from({ length: 3 }, () => ({ target: 8, targetMax: 12, load: 35, result: null })))
    expect(activeEntry(next)!.exerciseId).toBe(OTHER)
  })

  it('keeps the previous goal and leaves the load empty for an exercise never done', () => {
    expect(swap(start, OTHER, []).entries[0]!.sets[0]).toEqual({ target: 10, targetMax: 13, load: 0, result: null })
    expect(swap(start, 'plank', []).entries[0]).toMatchObject({ mode: 'time', sets: [{ target: 45 }, {}, {}] })
  })

  it('leaves the sets done to the first exercise and the rest running', () => {
    const next = swap(completeSet(start, first.id, 0, reps, 1000))
    expect(next.entries.map(({ exerciseId, sets }) => [exerciseId, sets.length])).toEqual([[FLY, 1], [OTHER, 2], ['chest-press', 3]])
    expect(sessionOf(next).rest?.endsAt).toBe(76_000)
    expect(activeEntry(endRest(next))!.exerciseId).toBe(OTHER)
    expect(adviseLoad(next.entries[0]!, [], exerciseOf(FLY))).toBeNull()
  })

  it('can be undone until a set is done, even after two replacements', () => {
    const done = completeSet(start, first.id, 0, reps, 1000)
    const twice = swap(swap(done), 'push-ups', [])
    expect(undoReplace(twice, activeEntry(twice)!.id).entries).toEqual(done.entries)
    const again = swap(swap(start), 'push-ups', [])
    expect(undoReplace(again, activeEntry(again)!.id).entries).toEqual(start.entries)
    const begun = completeSet(twice, activeEntry(twice)!.id, 0, reps, 2000)
    expect(undoReplace(begun, activeEntry(twice)!.id)).toBe(begun)
  })

  it('does not happen during a timed set and leaves no trace in finished workouts', () => {
    const timed = startTimer(start, first.id, 30, 0, 0)
    expect(swap(timed)).toBe(timed)
    expect(finish(swap(start), 0).entries.some((entry) => 'replaces' in entry)).toBe(false)
  })
})
