import { describe, expect, it } from 'vitest'
import type { LoggedSet, Workout, WorkoutEntry } from '../data/types'
import { activeEntry, addEntry, addSet, chooseEntry, completeSet, currentEntry, endRest, finish, lastDoneByPlan, removeSet, reopenSet, sessionOf, setResult, startTimer, stopTimer, suggest, takeEntry, toggleRest, viewEntry } from './session'

const set = (target: number, load: number, result: LoggedSet['result'] = null): LoggedSet => ({ target, load, result })
const reps = (value: number, load: number) => ({ reps: value, seconds: null, load })

const entry = (id: string, sets: LoggedSet[], over: Partial<WorkoutEntry> = {}): WorkoutEntry => ({
  id,
  exerciseId: id,
  exerciseName: id,
  machineId: null,
  mode: 'reps',
  askReps: false,
  restBetweenSets: 90,
  restAfter: 120,
  muscles: [],
  sets,
  ...over,
})

const workout = (...entries: WorkoutEntry[]): Workout => ({
  id: 'w',
  planId: 'push',
  name: 'Push',
  startedAt: 0,
  finishedAt: null,
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
  entries,
})

describe('moving between sets', () => {
  const start = workout(entry('a', [set(10, 50), set(10, 50)]), entry('b', [set(8, 20)]))

  it('uses the rest between sets, then the one after the exercise', () => {
    const first = completeSet(start, 'a', 0, reps(10, 50), 1000)
    expect(sessionOf(first)).toMatchObject({ entryId: 'a', rest: { startedAt: 1000, endsAt: 91_000 } })
    const second = completeSet(first, 'a', 1, reps(9, 50), 2000)
    expect(sessionOf(second)).toMatchObject({ entryId: 'a', activeId: 'b', rest: { endsAt: 122_000, set: { entryId: 'a', index: 1 } } })
    expect(sessionOf(endRest(second))).toMatchObject({ entryId: 'b', rest: null })
    expect(sessionOf(completeSet(second, 'b', 0, reps(8, 20), 3000)).rest).toBeNull()
  })

  it('ignores a second tap on the same set', () => {
    const first = completeSet(start, 'a', 0, reps(10, 50), 1000)
    expect(completeSet(first, 'a', 0, reps(1, 1), 1100)).toBe(first)
  })

  it('goes back to the skipped exercise when the others are finished', () => {
    const jumped = chooseEntry(start, 'b')
    expect(activeEntry(completeSet(jumped, 'b', 0, reps(8, 20), 0))?.id).toBe('a')
  })

  it('reopens a set ticked by mistake and stops the rest', () => {
    const done = completeSet(completeSet(start, 'a', 0, reps(10, 50), 1000), 'a', 1, reps(9, 50), 2000)
    const open = reopenSet(done, 'a', 1)
    expect(open.entries[0]!.sets.map(({ result }) => result)).toEqual([reps(10, 50), null])
    expect(sessionOf(open)).toMatchObject({ entryId: 'a', rest: null })
  })

  it('corrects a set without touching the rest', () => {
    const first = completeSet(start, 'a', 0, reps(10, 50), 1000)
    const fixed = setResult(first, 'a', 0, reps(7, 55))
    expect(fixed.entries[0]!.sets[0]!.result).toEqual(reps(7, 55))
    expect(fixed.session).toEqual(first.session)
  })

  it('stops the rest and resumes it from where it was', () => {
    const first = completeSet(start, 'a', 0, reps(10, 50), 0)
    const stopped = toggleRest(first, 30_000)
    expect(sessionOf(stopped).rest).toMatchObject({ endsAt: 90_000, stoppedAt: 30_000 })
    expect(sessionOf(toggleRest(stopped, 100_000)).rest).toMatchObject({ startedAt: 70_000, endsAt: 160_000, stoppedAt: null })
    expect(toggleRest(first, 95_000)).toBe(first)
  })

  it('at the end of a rest it does not change page while another exercise is viewed', () => {
    const viewing = viewEntry(completeSet(start, 'a', 0, reps(10, 50), 0), 'b')
    expect(sessionOf(endRest(viewing))).toMatchObject({ entryId: 'b', activeId: 'a', rest: null })
    expect(sessionOf(takeEntry(viewing, 'b'))).toMatchObject({ entryId: 'b', activeId: 'b', rest: null })
  })

  it('views a finished exercise without giving it the turn', () => {
    const done = workout(entry('a', [set(10, 50, reps(10, 50))]), entry('b', [set(8, 20)]))
    expect(sessionOf(chooseEntry({ ...done, session: { ...sessionOf(done), activeId: 'b' } }, 'a'))).toMatchObject({ entryId: 'a', activeId: 'b' })
  })

  it('resumes a workout saved by an earlier version', () => {
    const session = { entryId: 'b', rest: { startedAt: 0, endsAt: 1000 }, timer: null, timed: null } as unknown as Workout['session']
    expect(sessionOf({ ...start, session })).toEqual({ entryId: 'b', activeId: 'b', rest: null, timer: null, timed: null })
  })

  it('removes a set keeping the mark of the rest', () => {
    const second = completeSet(completeSet(start, 'a', 0, reps(10, 50), 0), 'a', 1, reps(9, 50), 0)
    expect(sessionOf(removeSet(second, 'a', 0)).rest?.set.index).toBe(0)
    expect(sessionOf(removeSet(second, 'a', 1)).rest).toBeNull()
    expect(sessionOf(removeSet(completeSet(start, 'a', 0, reps(10, 50), 0), 'a', 1)).activeId).toBe('b')
    expect(removeSet(start, 'b', 0)).toBe(start)
  })

  it('gives the turn to a set added to the exercise just finished', () => {
    const second = completeSet(completeSet(start, 'a', 0, reps(10, 50), 0), 'a', 1, reps(9, 50), 0)
    expect(sessionOf(addSet(second, 'a')).activeId).toBe('a')
    expect(sessionOf(addSet(endRest(second), 'a')).activeId).toBe('b')
  })

  it('adds exercises and sets', () => {
    const added = addEntry(start, entry('c', [set(10, 0)]))
    expect(added.entries.map(({ id }) => id)).toEqual(['a', 'c', 'b'])
    expect(currentEntry(added)?.id).toBe('c')
    expect(addSet(start, 'b').entries[1]!.sets).toEqual([set(8, 20), set(8, 20)])
  })
})

describe('timed sets', () => {
  const plank = entry('plank', [set(60, 0), set(60, 0)], { mode: 'time' })

  it('logs the time done and starts the rest from its end', () => {
    const running = startTimer(workout(plank), 'plank', 60, 0, 0)
    const late = stopTimer(running, 500_000)
    expect(late.entries[0]!.sets[0]!.result).toEqual({ reps: null, seconds: 60, load: 0 })
    expect(sessionOf(late).rest?.endsAt).toBe(150_000)
    expect(stopTimer(running, 42_000).entries[0]!.sets[0]!.result?.seconds).toBe(42)
  })

  it('waits for the reps if they have to be logged', () => {
    const stopped = stopTimer(startTimer(workout({ ...plank, askReps: true }), 'plank', 60, 5, 0), 60_000)
    expect(sessionOf(stopped)).toMatchObject({ timer: null, timed: { seconds: 60, load: 5 } })
    expect(stopped.entries[0]!.sets[0]!.result).toBeNull()
  })
})

describe('suggested values', () => {
  const range = (load: number, result: LoggedSet['result'] = null): LoggedSet => ({ ...set(6, load, result), targetMax: 10 })

  it('starts from the plan and follows the load used in the previous set', () => {
    expect(suggest(entry('a', [range(50)]), 0, [])).toEqual({ amount: 6, load: 50 })
    expect(suggest(entry('a', [range(50, reps(8, 52.5)), range(50)]), 1, []).load).toBe(52.5)
    expect(suggest(entry('a', [range(50, reps(8, 52.5)), range(40)]), 1, []).load).toBe(40)
  })

  it('takes the reps and a missing load from the last time', () => {
    expect(suggest(entry('a', [range(50)]), 0, [range(50, reps(9, 50))]).amount).toBe(9)
    expect(suggest(entry('a', [range(50)]), 0, [range(50, reps(9, 45))]).amount).toBe(6)
    expect(suggest(entry('a', [range(0)]), 0, [range(0, reps(12, 30))])).toEqual({ amount: 6, load: 30 })
  })
})

it('ends a forgotten workout at the time of its last change', () => {
  const open = { ...workout(), updatedAt: 1000 }
  expect(finish(open, 2000)).toMatchObject({ finishedAt: 2000 })
  expect(finish(open, 100_000_000).finishedAt).toBe(1000)
  expect('session' in finish({ ...open, session: sessionOf(open) }, 2000)).toBe(false)
})

it('finds the last time of each plan, leaving out workouts in progress', () => {
  const done = (planId: string, startedAt: number): Workout => ({ ...workout(), planId, startedAt, finishedAt: startedAt + 1 })
  expect([...lastDoneByPlan([done('push', 5), done('push', 9), done('pull', 6), { ...workout(), planId: 'leg', startedAt: 7 }])]).toEqual([['push', 9], ['pull', 6]])
})
