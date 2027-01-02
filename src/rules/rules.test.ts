import { describe, expect, it } from 'vitest'
import { BACK, DEEP_REGIONS, FRONT } from '../components/bodyShapes'
import { headIds, MUSCLE_IDS, muscleInfo } from '../data/muscles'
import type { Exercise, LoggedSet, Machine, MuscleTarget, PlanItem, Workout, WorkoutEntry } from '../data/types'
import { buildCatalog } from './catalog'
import { estimateDuration } from './duration'
import { exerciseHistory, maxLoad } from './history'
import { byActivation, setLevel, topLevel } from './activation'
import { goalLevel, goalsFrom, STANDARD_GOALS } from './goals'
import { setsPerMuscle, shade, trainedTargets } from './muscleSets'
import { barGoal } from './periods'

const done = (load: number, reps = 10): LoggedSet => ({ target: reps, load, result: { reps, seconds: null, load } })
const skipped = (load: number): LoggedSet => ({ target: 10, load, result: null })

function entry(sets: LoggedSet[], muscles: MuscleTarget[] = [], over: Partial<WorkoutEntry> = {}): WorkoutEntry {
  return {
    id: 'e',
    exerciseId: 'chest-press',
    exerciseName: 'Chest press',
    machineId: 'm',
    mode: 'reps',
    askReps: false,
    restBetweenSets: 90,
    restAfter: 120,
    muscles,
    sets,
    ...over,
  }
}

function workout(id: string, startedAt: number, entries: WorkoutEntry[], over: Partial<Workout> = {}): Workout {
  return { id, planId: null, name: 'Push', startedAt, finishedAt: startedAt + 1, createdAt: 0, updatedAt: 0, deletedAt: null, entries, ...over }
}

const item = (over: Partial<PlanItem>): PlanItem => ({
  id: 'i',
  exerciseId: 'x',
  mode: 'reps',
  askReps: false,
  restBetweenSets: 90,
  restAfter: 120,
  sets: [],
  ...over,
})

describe('estimated duration', () => {
  it('adds preparation, sets and rests, without the final rest', () => {
    const reps = item({ sets: [{ target: 10, load: 40 }, { target: 5, load: 50 }] })
    const time = item({ mode: 'time', sets: [{ target: 60, load: 0 }] })
    expect(estimateDuration([reps, time])).toBe(60 + 60 + 90 + 120 + (60 + 60))
  })

  it('is zero for an empty plan', () => {
    expect(estimateDuration([])).toBe(0)
  })
})

describe('activation', () => {
  const chest: MuscleTarget = { muscle: 'chest', level: 'medium' }

  it('changing one part leaves the others as they were', () => {
    const upper = setLevel(chest, 'upper', 'high')
    expect(upper.level).toEqual({ upper: 'high', middle: 'medium', lower: 'medium' })
    expect(topLevel(upper)).toBe('high')
    expect(setLevel(upper, 'upper', 'medium').level).toBe('medium')
  })

  it('turns off a part but not the last one left', () => {
    const triceps: MuscleTarget = { muscle: 'triceps', level: { long: 'high', medial: 'low' } }
    const onlyLong = setLevel(triceps, 'medial', null)
    expect(onlyLong.level).toEqual({ long: 'high' })
    expect(setLevel(onlyLong, 'long', null)).toBe(onlyLong)
  })
})

describe('sets per muscle', () => {
  const three = [done(50), done(55), done(60)]

  it('counts 1, half or a quarter of a set by level', () => {
    const muscles: MuscleTarget[] = [
      { muscle: 'lats', level: 'high' },
      { muscle: 'brachialis', level: 'medium' },
      { muscle: 'lowerBack', level: 'low' },
    ]
    expect(setsPerMuscle([entry(three, muscles)])).toEqual([
      { muscle: 'lats', sets: 3, heads: {} },
      { muscle: 'brachialis', sets: 1.5, heads: {} },
      { muscle: 'lowerBack', sets: 0.75, heads: {} },
    ])
  })

  it('counts a muscle once, at its highest level, with the detail of its parts', () => {
    const muscles: MuscleTarget[] = [{ muscle: 'delts', level: { front: 'high', side: 'medium' } }]
    expect(setsPerMuscle([entry(three, muscles)])).toEqual([{ muscle: 'delts', sets: 3, heads: { front: 3, side: 1.5 } }])
  })

  it('gives each part the sets of the whole muscle', () => {
    const whole = entry(three, [{ muscle: 'biceps', level: 'medium' }])
    const long = entry([done(10)], [{ muscle: 'biceps', level: { long: 'high' } }])
    expect(setsPerMuscle([whole, long])).toEqual([{ muscle: 'biceps', sets: 2.5, heads: { long: 2.5, short: 1.5 } }])
  })

  it('ignores sets not done and sorts from the most trained', () => {
    const abs = entry([done(30), skipped(30)], [{ muscle: 'abs', level: 'high' }])
    const lats = entry(three, [{ muscle: 'lats', level: 'high' }])
    const none = entry([skipped(10)], [{ muscle: 'obliques', level: 'high' }])
    expect(setsPerMuscle([abs, lats, none]).map(({ muscle, sets }) => [muscle, sets])).toEqual([['lats', 3], ['abs', 1]])
  })
})

describe('history', () => {
  it('finds the highest load among the sets done', () => {
    expect(maxLoad([done(50), done(57.5), skipped(80)])).toBe(57.5)
    expect(maxLoad([skipped(80)])).toBeNull()
  })

  it('keeps machines separate and sorts by date', () => {
    const workouts = [
      workout('b', 200, [entry([done(60)])]),
      workout('a', 100, [entry([done(55)]), entry([done(90)], [], { machineId: 'borealis' })]),
    ]
    expect(exerciseHistory(workouts, 'chest-press', 'm').map((p) => [p.workoutId, p.maxLoad])).toEqual([['a', 55], ['b', 60]])
    expect(exerciseHistory(workouts, 'chest-press', 'borealis').map((p) => p.maxLoad)).toEqual([90])
  })

  it('leaves out workouts in progress, deleted or without sets done', () => {
    const workouts = [
      workout('active', 1, [entry([done(1)])], { finishedAt: null }),
      workout('deleted', 2, [entry([done(1)])], { deletedAt: 3 }),
      workout('empty', 3, [entry([skipped(1)])]),
    ]
    expect(exerciseHistory(workouts, 'chest-press', 'm')).toEqual([])
  })
})

describe('muscles', () => {
  it('there are 19 with different names', () => {
    expect(new Set(MUSCLE_IDS.map((id) => muscleInfo(id).name)).size).toBe(19)
  })

  it('all appear in the figure, except the deep parts', () => {
    const drawn = new Set([...FRONT.shapes, ...BACK.shapes].map((shape) => shape.region))
    const regions = MUSCLE_IDS.flatMap((id) => (headIds(id).length ? headIds(id).map((head) => `${id}.${head}`) : [id]))
    expect(regions.filter((region) => !drawn.has(region))).toEqual(DEEP_REGIONS)
    drawn.delete('')
    expect([...drawn].filter((region) => !regions.includes(region))).toEqual([])
  })
})

describe('exercise list', () => {
  const machine = (id: string, brand: string, model: string): Machine => ({
    id, brand, model, line: '', loadType: 'stack', loadStep: 2.5, notes: '', createdAt: 10, updatedAt: 10, deletedAt: null,
  })
  const machines = [machine('p', 'Borealis', 'Pectoral'), machine('c', 'Acme', 'Chest press'), machine('v', 'Acme', 'Unused')]
  const exercise = (id: string, name: string, machineId: string | null, muscle: 'chest' | 'triceps' | 'delts' | 'lats'): Exercise => ({
    id, name, equipment: machineId ? 'machine' : 'bodyweight', tool: null, dumbbellLoad: 'one', oneSide: false, timeOnly: false, bodyShare: 0, settings: [], machineId,
    muscles: [{ muscle, level: 'high' }], notes: '', createdAt: 10, updatedAt: 10, deletedAt: null,
  })
  const exercises: Exercise[] = [
    { ...exercise('curl', 'Hammer curl', null, 'delts'), equipment: 'freeWeights', tool: 'dumbbells' },
    exercise('pull-ups', 'Pull-ups', null, 'lats'),
    exercise('reverse-pectoral', 'Reverse pectoral', 'p', 'delts'),
    exercise('fly', 'Fly', 'p', 'chest'),
    exercise('chest-press', 'Chest press', 'c', 'triceps'),
  ]

  it('shows machines in alphabetical order, each with its exercises', () => {
    const catalog = buildCatalog(machines, exercises, '')
    expect(catalog.machines.map((item) => [item.machine.model, item.exercises.map(({ id }) => id)])).toEqual([
      ['Chest press', ['chest-press']],
      ['Pectoral', ['fly', 'reverse-pectoral']],
      ['Unused', []],
    ])
    expect(catalog.others.map(({ kind }) => kind)).toEqual(['freeWeights', 'bodyweight'])
  })

  it('searches by brand, exercise and muscle', () => {
    const search = (query: string) => buildCatalog(machines, exercises, query).machines.map((item) => [item.machine.model, item.exercises.length])
    expect(search('borealis')).toEqual([['Pectoral', 2]])
    expect(search('fly')).toEqual([['Pectoral', 1]])
    expect(search('triceps')).toEqual([['Chest press', 1]])
    expect(search('missing')).toEqual([])
  })
})

it('sorts muscles from the most to the least activated', () => {
  const muscles: MuscleTarget[] = [
    { muscle: 'abs', level: 'low' },
    { muscle: 'quads', level: { rectusFemoris: 'low', vastusLateralis: 'high' } },
    { muscle: 'calves', level: 'medium' },
    { muscle: 'glutes', level: 'high' },
  ]
  expect(byActivation(muscles).map(({ muscle }) => muscle)).toEqual(['quads', 'glutes', 'calves', 'abs'])
})

it('colours muscles in proportion to the most trained', () => {
  const totals = setsPerMuscle([
    entry([done(10), done(10), done(10)], [{ muscle: 'chest', level: { upper: 'high', middle: 'medium' } }, { muscle: 'abs', level: 'low' }]),
  ])
  expect(trainedTargets(totals)).toEqual([
    { muscle: 'chest', level: { upper: 'high', middle: 'medium' } },
    { muscle: 'abs', level: 'low' },
  ])
})

it('compares sets with the goal, standard or chosen', () => {
  const goals = goalsFrom([{ id: 'calves', sets: 6, createdAt: 1, updatedAt: 1, deletedAt: null }])
  expect(goals).toEqual({ ...STANDARD_GOALS, calves: 6 })
  expect([10, 9.5, 5, 4.9].map((sets) => goalLevel(sets, 10))).toEqual(['high', 'medium', 'medium', 'low'])
  expect([barGoal(10, 7), barGoal(10, 90), barGoal(10, 365)]).toEqual([null, 10, 43])
})

it('lightens the accent up to the most trained muscle', () => {
  expect([0, 5, 10].map((sets) => shade(sets, 10))).toEqual([
    'color-mix(in srgb, var(--accent) 0%, var(--shade-low))',
    'color-mix(in srgb, var(--accent) 100%, var(--shade-low))',
    'color-mix(in srgb, var(--shade-high) 100%, var(--accent))',
  ])
})
