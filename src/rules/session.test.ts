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

describe('passaggio tra le serie', () => {
  const start = workout(entry('a', [set(10, 50), set(10, 50)]), entry('b', [set(8, 20)]))

  it('usa la pausa tra le serie, poi quella dopo l’esercizio', () => {
    const first = completeSet(start, 'a', 0, reps(10, 50), 1000)
    expect(sessionOf(first)).toMatchObject({ entryId: 'a', rest: { startedAt: 1000, endsAt: 91_000 } })
    const second = completeSet(first, 'a', 1, reps(9, 50), 2000)
    expect(sessionOf(second)).toMatchObject({ entryId: 'a', activeId: 'b', rest: { endsAt: 122_000, set: { entryId: 'a', index: 1 } } })
    expect(sessionOf(endRest(second))).toMatchObject({ entryId: 'b', rest: null })
    expect(sessionOf(completeSet(second, 'b', 0, reps(8, 20), 3000)).rest).toBeNull()
  })

  it('ignora un secondo tocco sulla stessa serie', () => {
    const first = completeSet(start, 'a', 0, reps(10, 50), 1000)
    expect(completeSet(first, 'a', 0, reps(1, 1), 1100)).toBe(first)
  })

  it('torna all’esercizio saltato quando gli altri sono finiti', () => {
    const jumped = chooseEntry(start, 'b')
    expect(activeEntry(completeSet(jumped, 'b', 0, reps(8, 20), 0))?.id).toBe('a')
  })

  it('riapre una serie segnata per sbaglio e ferma la pausa', () => {
    const done = completeSet(completeSet(start, 'a', 0, reps(10, 50), 1000), 'a', 1, reps(9, 50), 2000)
    const open = reopenSet(done, 'a', 1)
    expect(open.entries[0]!.sets.map(({ result }) => result)).toEqual([reps(10, 50), null])
    expect(sessionOf(open)).toMatchObject({ entryId: 'a', rest: null })
  })

  it('corregge una serie senza toccare la pausa', () => {
    const first = completeSet(start, 'a', 0, reps(10, 50), 1000)
    const fixed = setResult(first, 'a', 0, reps(7, 55))
    expect(fixed.entries[0]!.sets[0]!.result).toEqual(reps(7, 55))
    expect(fixed.session).toEqual(first.session)
  })

  it('ferma la pausa e la riprende da dov’era', () => {
    const first = completeSet(start, 'a', 0, reps(10, 50), 0)
    const stopped = toggleRest(first, 30_000)
    expect(sessionOf(stopped).rest).toMatchObject({ endsAt: 90_000, stoppedAt: 30_000 })
    expect(sessionOf(toggleRest(stopped, 100_000)).rest).toMatchObject({ startedAt: 70_000, endsAt: 160_000, stoppedAt: null })
    expect(toggleRest(first, 95_000)).toBe(first)
  })

  it('a fine pausa non cambia pagina se si guarda un altro esercizio', () => {
    const viewing = viewEntry(completeSet(start, 'a', 0, reps(10, 50), 0), 'b')
    expect(sessionOf(endRest(viewing))).toMatchObject({ entryId: 'b', activeId: 'a', rest: null })
    expect(sessionOf(takeEntry(viewing, 'b'))).toMatchObject({ entryId: 'b', activeId: 'b', rest: null })
  })

  it('guarda un esercizio finito senza passargli il turno', () => {
    const done = workout(entry('a', [set(10, 50, reps(10, 50))]), entry('b', [set(8, 20)]))
    expect(sessionOf(chooseEntry({ ...done, session: { ...sessionOf(done), activeId: 'b' } }, 'a'))).toMatchObject({ entryId: 'a', activeId: 'b' })
  })

  it('riprende un allenamento salvato dalla versione precedente', () => {
    const session = { entryId: 'b', rest: { startedAt: 0, endsAt: 1000 }, timer: null, timed: null } as unknown as Workout['session']
    expect(sessionOf({ ...start, session })).toEqual({ entryId: 'b', activeId: 'b', rest: null, timer: null, timed: null })
  })

  it('toglie una serie tenendo il segno della pausa', () => {
    const second = completeSet(completeSet(start, 'a', 0, reps(10, 50), 0), 'a', 1, reps(9, 50), 0)
    expect(sessionOf(removeSet(second, 'a', 0)).rest?.set.index).toBe(0)
    expect(sessionOf(removeSet(second, 'a', 1)).rest).toBeNull()
    expect(sessionOf(removeSet(completeSet(start, 'a', 0, reps(10, 50), 0), 'a', 1)).activeId).toBe('b')
    expect(removeSet(start, 'b', 0)).toBe(start)
  })

  it('dà il turno alla serie aggiunta all’esercizio appena finito', () => {
    const second = completeSet(completeSet(start, 'a', 0, reps(10, 50), 0), 'a', 1, reps(9, 50), 0)
    expect(sessionOf(addSet(second, 'a')).activeId).toBe('a')
    expect(sessionOf(addSet(endRest(second), 'a')).activeId).toBe('b')
  })

  it('aggiunge esercizi e serie', () => {
    const added = addEntry(start, entry('c', [set(10, 0)]))
    expect(added.entries.map(({ id }) => id)).toEqual(['a', 'c', 'b'])
    expect(currentEntry(added)?.id).toBe('c')
    expect(addSet(start, 'b').entries[1]!.sets).toEqual([set(8, 20), set(8, 20)])
  })
})

describe('serie a tempo', () => {
  const plank = entry('plank', [set(60, 0), set(60, 0)], { mode: 'time' })

  it('registra il tempo svolto e fa partire la pausa dalla fine', () => {
    const running = startTimer(workout(plank), 'plank', 60, 0, 0)
    const late = stopTimer(running, 500_000)
    expect(late.entries[0]!.sets[0]!.result).toEqual({ reps: null, seconds: 60, load: 0 })
    expect(sessionOf(late).rest?.endsAt).toBe(150_000)
    expect(stopTimer(running, 42_000).entries[0]!.sets[0]!.result?.seconds).toBe(42)
  })

  it('aspetta le ripetizioni se vanno segnate', () => {
    const stopped = stopTimer(startTimer(workout({ ...plank, askReps: true }), 'plank', 60, 5, 0), 60_000)
    expect(sessionOf(stopped)).toMatchObject({ timer: null, timed: { seconds: 60, load: 5 } })
    expect(stopped.entries[0]!.sets[0]!.result).toBeNull()
  })
})

describe('valori proposti', () => {
  const range = (load: number, result: LoggedSet['result'] = null): LoggedSet => ({ ...set(6, load, result), targetMax: 10 })

  it('parte dalla scheda e segue il carico usato nella serie prima', () => {
    expect(suggest(entry('a', [range(50)]), 0, [])).toEqual({ amount: 6, load: 50 })
    expect(suggest(entry('a', [range(50, reps(8, 52.5)), range(50)]), 1, []).load).toBe(52.5)
    expect(suggest(entry('a', [range(50, reps(8, 52.5)), range(40)]), 1, []).load).toBe(40)
  })

  it('riprende dall’ultima volta le ripetizioni e il carico mancante', () => {
    expect(suggest(entry('a', [range(50)]), 0, [range(50, reps(9, 50))]).amount).toBe(9)
    expect(suggest(entry('a', [range(50)]), 0, [range(50, reps(9, 45))]).amount).toBe(6)
    expect(suggest(entry('a', [range(0)]), 0, [range(0, reps(12, 30))])).toEqual({ amount: 6, load: 30 })
  })
})

it('chiude un allenamento dimenticato all’ora dell’ultima modifica', () => {
  const open = { ...workout(), updatedAt: 1000 }
  expect(finish(open, 2000)).toMatchObject({ finishedAt: 2000 })
  expect(finish(open, 100_000_000).finishedAt).toBe(1000)
  expect('session' in finish({ ...open, session: sessionOf(open) }, 2000)).toBe(false)
})

it('trova l’ultima volta di ogni scheda, senza contare gli allenamenti in corso', () => {
  const done = (planId: string, startedAt: number): Workout => ({ ...workout(), planId, startedAt, finishedAt: startedAt + 1 })
  expect([...lastDoneByPlan([done('push', 5), done('push', 9), done('pull', 6), { ...workout(), planId: 'leg', startedAt: 7 }])]).toEqual([['push', 9], ['pull', 6]])
})
