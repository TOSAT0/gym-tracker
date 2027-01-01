import { describe, expect, it } from 'vitest'
import { BACK, DEEP_REGIONS, FRONT } from '../components/bodyShapes'
import { headIds, MUSCLE_IDS, muscleInfo } from '../data/muscles'
import type { Exercise, LoggedSet, Machine, MuscleTarget, PlanItem, Workout, WorkoutEntry } from '../data/types'
import { buildCatalog } from './catalog'
import { estimateDuration } from './duration'
import { exerciseHistory, maxLoad } from './history'
import { byActivation, setLevel, topLevel } from './activation'
import { setsPerMuscle, trainedTargets } from './muscleSets'

const done = (load: number, reps = 10): LoggedSet => ({ target: reps, load, result: { reps, seconds: null, load } })
const skipped = (load: number): LoggedSet => ({ target: 10, load, result: null })

function entry(sets: LoggedSet[], muscles: MuscleTarget[] = [], over: Partial<WorkoutEntry> = {}): WorkoutEntry {
  return {
    id: 'e',
    exerciseId: 'chest-press',
    exerciseName: 'Chest press',
    machineId: 'technogym',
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

describe('durata stimata', () => {
  it('somma preparazione, serie e pause, senza la pausa finale', () => {
    const reps = item({ sets: [{ target: 10, load: 40 }, { target: 5, load: 50 }] })
    const time = item({ mode: 'time', sets: [{ target: 60, load: 0 }] })
    expect(estimateDuration([reps, time])).toBe(60 + 60 + 90 + 120 + (60 + 60))
  })

  it('vale zero per una scheda vuota', () => {
    expect(estimateDuration([])).toBe(0)
  })
})

describe('attivazione', () => {
  const chest: MuscleTarget = { muscle: 'chest', level: 'medium' }

  it('cambiando un fascio lascia gli altri come erano', () => {
    const upper = setLevel(chest, 'upper', 'high')
    expect(upper.level).toEqual({ upper: 'high', middle: 'medium', lower: 'medium' })
    expect(topLevel(upper)).toBe('high')
    expect(setLevel(upper, 'upper', 'medium').level).toBe('medium')
  })

  it('spegne un fascio ma non l’ultimo rimasto', () => {
    const triceps: MuscleTarget = { muscle: 'triceps', level: { long: 'high', medial: 'low' } }
    const onlyLong = setLevel(triceps, 'medial', null)
    expect(onlyLong.level).toEqual({ long: 'high' })
    expect(setLevel(onlyLong, 'long', null)).toBe(onlyLong)
  })
})

describe('serie per muscolo', () => {
  const three = [done(50), done(55), done(60)]

  it('conta 1, mezza o un quarto di serie secondo il livello', () => {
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

  it('conta il muscolo una volta, al livello più alto, con il dettaglio dei fasci', () => {
    const muscles: MuscleTarget[] = [{ muscle: 'delts', level: { front: 'high', side: 'medium' } }]
    expect(setsPerMuscle([entry(three, muscles)])).toEqual([{ muscle: 'delts', sets: 3, heads: { front: 3, side: 1.5 } }])
  })

  it('attribuisce a ogni fascio le serie del muscolo intero', () => {
    const whole = entry(three, [{ muscle: 'biceps', level: 'medium' }])
    const long = entry([done(10)], [{ muscle: 'biceps', level: { long: 'high' } }])
    expect(setsPerMuscle([whole, long])).toEqual([{ muscle: 'biceps', sets: 2.5, heads: { long: 2.5, short: 1.5 } }])
  })

  it('ignora le serie non fatte e ordina dal più allenato', () => {
    const abs = entry([done(30), skipped(30)], [{ muscle: 'abs', level: 'high' }])
    const lats = entry(three, [{ muscle: 'lats', level: 'high' }])
    const none = entry([skipped(10)], [{ muscle: 'obliques', level: 'high' }])
    expect(setsPerMuscle([abs, lats, none]).map(({ muscle, sets }) => [muscle, sets])).toEqual([['lats', 3], ['abs', 1]])
  })
})

describe('storico', () => {
  it('trova il carico massimo tra le serie fatte', () => {
    expect(maxLoad([done(50), done(57.5), skipped(80)])).toBe(57.5)
    expect(maxLoad([skipped(80)])).toBeNull()
  })

  it('tiene separate le macchine e ordina per data', () => {
    const workouts = [
      workout('b', 200, [entry([done(60)])]),
      workout('a', 100, [entry([done(55)]), entry([done(90)], [], { machineId: 'panatta' })]),
    ]
    expect(exerciseHistory(workouts, 'chest-press', 'technogym').map((p) => [p.workoutId, p.maxLoad])).toEqual([['a', 55], ['b', 60]])
    expect(exerciseHistory(workouts, 'chest-press', 'panatta').map((p) => p.maxLoad)).toEqual([90])
  })

  it('esclude allenamenti in corso, eliminati o senza serie fatte', () => {
    const workouts = [
      workout('corso', 1, [entry([done(1)])], { finishedAt: null }),
      workout('eliminato', 2, [entry([done(1)])], { deletedAt: 3 }),
      workout('vuoto', 3, [entry([skipped(1)])]),
    ]
    expect(exerciseHistory(workouts, 'chest-press', 'technogym')).toEqual([])
  })
})

describe('muscoli', () => {
  it('sono 19 con nomi diversi', () => {
    expect(new Set(MUSCLE_IDS.map((id) => muscleInfo(id).name)).size).toBe(19)
  })

  it('compaiono tutti nella figura, tranne i fasci profondi', () => {
    const drawn = new Set([...FRONT.shapes, ...BACK.shapes].map((shape) => shape.region))
    const regions = MUSCLE_IDS.flatMap((id) => (headIds(id).length ? headIds(id).map((head) => `${id}.${head}`) : [id]))
    expect(regions.filter((region) => !drawn.has(region))).toEqual(DEEP_REGIONS)
    drawn.delete('')
    expect([...drawn].filter((region) => !regions.includes(region))).toEqual([])
  })
})

describe('elenco degli esercizi', () => {
  const machine = (id: string, brand: string, model: string): Machine => ({
    id, brand, model, line: '', loadType: 'stack', loadStep: 2.5, notes: '', createdAt: 10, updatedAt: 10, deletedAt: null,
  })
  const machines = [machine('p', 'Panatta', 'Pectoral'), machine('c', 'Technogym', 'Chest press'), machine('v', 'Technogym', 'Vuota')]
  const exercise = (id: string, name: string, machineId: string | null, muscle: 'chest' | 'triceps' | 'delts' | 'lats'): Exercise => ({
    id, name, equipment: machineId ? 'machine' : 'bodyweight', tool: null, dumbbellLoad: 'one', oneSide: false, timeOnly: false, settings: [], machineId,
    muscles: [{ muscle, level: 'high' }], notes: '', createdAt: 10, updatedAt: 10, deletedAt: null,
  })
  const exercises: Exercise[] = [
    { ...exercise('curl', 'Hammer curl', null, 'delts'), equipment: 'freeWeights', tool: 'dumbbells' },
    exercise('trazioni', 'Trazioni', null, 'lats'),
    exercise('pectoral-contrario', 'Pectoral al contrario', 'p', 'delts'),
    exercise('croci', 'Croci', 'p', 'chest'),
    exercise('chest-press', 'Chest press', 'c', 'triceps'),
  ]

  it('mostra i macchinari in ordine alfabetico, ognuno con i suoi esercizi', () => {
    const catalog = buildCatalog(machines, exercises, '')
    expect(catalog.machines.map((item) => [item.machine.model, item.exercises.map(({ id }) => id)])).toEqual([
      ['Chest press', ['chest-press']],
      ['Pectoral', ['croci', 'pectoral-contrario']],
      ['Vuota', []],
    ])
    expect(catalog.others.map(({ kind }) => kind)).toEqual(['freeWeights', 'bodyweight'])
  })

  it('cerca per marca, esercizio e muscolo', () => {
    const search = (query: string) => buildCatalog(machines, exercises, query).machines.map((item) => [item.machine.model, item.exercises.length])
    expect(search('panatta')).toEqual([['Pectoral', 2]])
    expect(search('croci')).toEqual([['Pectoral', 1]])
    expect(search('tricipite')).toEqual([['Chest press', 1]])
    expect(search('inesistente')).toEqual([])
  })
})

it('ordina i muscoli dal più al meno attivato', () => {
  const muscles: MuscleTarget[] = [
    { muscle: 'abs', level: 'low' },
    { muscle: 'quads', level: { rectusFemoris: 'low', vastusLateralis: 'high' } },
    { muscle: 'calves', level: 'medium' },
    { muscle: 'glutes', level: 'high' },
  ]
  expect(byActivation(muscles).map(({ muscle }) => muscle)).toEqual(['quads', 'glutes', 'calves', 'abs'])
})

it('colora i muscoli in proporzione al più allenato', () => {
  const totals = setsPerMuscle([
    entry([done(10), done(10), done(10)], [{ muscle: 'chest', level: { upper: 'high', middle: 'medium' } }, { muscle: 'abs', level: 'low' }]),
  ])
  expect(trainedTargets(totals)).toEqual([
    { muscle: 'chest', level: { upper: 'high', middle: 'medium' } },
    { muscle: 'abs', level: 'low' },
  ])
})
