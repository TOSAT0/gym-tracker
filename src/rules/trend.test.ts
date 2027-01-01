import { describe, expect, it } from 'vitest'
import type { Exercise, LoggedSet, Machine, Workout } from '../data/types'
import type { HistoryPoint } from './history'
import { muscleBars, weeklySets, weeksIn } from './periods'
import { nextStep } from './progression'
import { estimatedMax, groupByLoad, repsPoints, totalVolume } from './trend'

const plates = { loadType: 'plates', loadStep: 2.5 } as Machine
const press = { equipment: 'machine' } as Exercise

const sets = (load: number, reps: number[]): LoggedSet[] => reps.map((done) => ({ target: 6, targetMax: 8, load, result: { reps: done, seconds: null, load } }))
const point = (workoutId: string, load: number, reps: number[]): HistoryPoint => ({ workoutId, date: 0, sets: sets(load, reps), maxLoad: load })

describe('prossimo aumento', () => {
  it('conta le ripetizioni che mancano', () => {
    expect(nextStep(sets(50, [8, 7, 7]), press, plates)).toEqual({ from: 50, to: 52.5, reps: [8, 7, 7], goals: [8, 8, 8], missing: 2 })
    expect(nextStep(sets(50, [8, 9, 8]), press, plates)?.missing).toBe(0)
  })

  it('non si calcola con carichi diversi, senza carico o a tempo', () => {
    expect(nextStep([...sets(50, [8]), ...sets(45, [8])], press, plates)).toBeNull()
    expect(nextStep(sets(0, [8]), press, plates)).toBeNull()
    expect(nextStep([{ target: 45, load: 10, result: { reps: null, seconds: 45, load: 10 } }], press, plates)).toBeNull()
  })
})

it('divide gli allenamenti per carico e riconosce gli obiettivi raggiunti', () => {
  const points = repsPoints([point('a', 45, [8, 7, 6]), point('b', 45, [8, 8, 8]), point('c', 47.5, [7, 6, 6]), point('d', 45, [8, 8, 8])], press, plates)
  expect(points.map(({ total, goal, reached }) => [total, goal, reached])).toEqual([[21, 24, false], [24, 24, true], [19, 24, false], [24, 24, true]])
  expect(groupByLoad(points).map(({ load, start, points: group }) => [load, start, group.length])).toEqual([[45, 0, 2], [47.5, 2, 1], [45, 3, 1]])
})

it('stima la forza dalla serie migliore e somma i chili', () => {
  expect(estimatedMax(point('a', 50, [8, 7, 7]))).toBe(63.3)
  expect(estimatedMax(point('a', 50, [1]))).toBe(50)
  expect(totalVolume(point('a', 50, [8, 7, 7]))).toBe(1100)
})

describe('serie per muscolo nel tempo', () => {
  const now = new Date(2027, 0, 1, 12).getTime()
  const workout = (days: number, done: number): Workout =>
    ({ id: `${days}`, startedAt: new Date(2027, 0, 1 - days, 10).getTime(), finishedAt: 1, deletedAt: null, entries: [{ muscles: [{ muscle: 'chest', level: 'high' }], sets: sets(50, Array(done).fill(8)) }] }) as unknown as Workout
  const workouts = [workout(0, 3), workout(7, 6), workout(14, 9)]

  it('fa la media sulle settimane trascorse, al massimo quelle del periodo', () => {
    expect(weeksIn(workouts, 7, now)).toBe(1)
    expect(weeksIn(workouts, 90, now)).toBeCloseTo(15 / 7)
    expect(weeksIn([workout(200, 1)], 30, now)).toBeCloseTo(30 / 7)
    expect(weeksIn([workout(0, 1)], 30, now)).toBe(1)
    expect(weeklySets(workouts, 2)[0]).toMatchObject({ muscle: 'chest', sets: 9 })
  })

  it('divide in giorni, settimane o mesi', () => {
    expect(muscleBars(workouts, 'chest', 7, now).map(({ sets: done }) => done)).toEqual([0, 0, 0, 0, 0, 0, 3])
    expect(muscleBars(workouts, 'chest', 30, now).map(({ sets: done }) => done)).toEqual([0, 0, 9, 6, 3])
    expect(muscleBars(workouts, 'chest', 90, now)).toHaveLength(13)
    expect(muscleBars(workouts, 'chest', 365, now).slice(-2).map(({ sets: done }) => done)).toEqual([15, 3])
  })
})
