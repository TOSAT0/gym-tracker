import { describe, expect, it } from 'vitest'
import { presetExercises, presetMachines } from '../data/presets'
import type { LoggedSet, PlanItem, WorkoutEntry } from '../data/types'
import { newEntry } from '../data/workouts'
import { type HistoryPoint, maxLoad } from './history'
import { adviseLoad, increase, splitLoad } from './progression'

const exercises = presetExercises()
const machines = presetMachines()
const exerciseOf = (id: string) => exercises.find((exercise) => exercise.id === id)!
const machineOf = (id: string) => machines.find((machine) => machine.id === exerciseOf(id).machineId)

/** Esercizio, ripetizioni minime e massime, carico. */
const ROWS: [string, number, number, number][] = [
  ['mb82-panca-inclinata', 6, 8, 40],
  ['mg05-spinte-orizzontali', 8, 10, 70],
  ['1fw043-croci', 10, 13, 15],
  ['mg20-tirate-verticali', 8, 10, 60],
  ['pg12-rematore-a-gomiti-larghi', 6, 8, 30],
  ['mnwp-rematore-seduto-con-triangolo', 8, 10, 40],
  ['mq0f-alzate-laterali', 10, 13, 6.25],
  ['mq0f-estensioni-sopra-la-testa', 10, 13, 15],
  ['mq0f-bayesian-curl', 8, 10, 10],
  ['mnnc-croci-inverse', 10, 13, 13],
  ['hammer-curl', 8, 12, 12],
  ['mg75-spinta-piedi-al-centro', 8, 10, 120],
  ['mnjc-estensioni-delle-gambe', 10, 12, 40],
  ['mq0f-crunch', 10, 13, 0],
]

const items = ROWS.map(
  ([exerciseId, target, targetMax, load]): PlanItem => ({ id: exerciseId, exerciseId, mode: 'reps', askReps: false, restBetweenSets: 90, restAfter: 120, sets: Array.from({ length: 3 }, () => ({ target, targetMax, load })) }),
)

/** Esercizio con le ripetizioni fatte in ogni serie. */
function entryOf(id: string, reps: number[], load?: number): WorkoutEntry {
  const entry = newEntry(items.find(({ exerciseId }) => exerciseId === id)!, exerciseOf(id))
  const planned = entry.sets[0]!
  return { ...entry, sets: reps.map((count) => ({ ...planned, result: { reps: count, seconds: null, load: load ?? planned.load } })) }
}

const point = (sets: LoggedSet[]): HistoryPoint => ({ workoutId: 'w', date: 0, sets, maxLoad: maxLoad(sets)! })

const advise = (entry: WorkoutEntry, before: HistoryPoint[] = []) => adviseLoad(entry, before, exerciseOf(entry.exerciseId), machineOf(entry.exerciseId))

describe('prossimo carico', () => {
  it('propone un carico che si può montare per ogni tipo di attrezzo', () => {
    const found = items
      .filter(({ sets }) => sets[0]!.load > 0)
      .map(({ exerciseId, sets }) => {
        const { target, targetMax, load } = sets[0]!
        const next = increase(load, targetMax! - target, exerciseOf(exerciseId), machineOf(exerciseId))
        return `${exerciseOf(exerciseId).name}: ${load} > ${next.load}, a ${Math.max(targetMax!, target + next.cost)}`
      })
    expect(found).toMatchInlineSnapshot(`
      [
        "Panca inclinata: 40 > 42.5, a 9",
        "Spinte orizzontali: 70 > 72.5, a 10",
        "Croci: 15 > 16.25, a 13",
        "Tirate verticali: 60 > 62.5, a 10",
        "Rematore a gomiti larghi: 30 > 31.25, a 8",
        "Rematore seduto con triangolo: 40 > 42, a 10",
        "Alzate laterali: 6.25 > 6.5, a 13",
        "Estensioni sopra la testa: 15 > 16.25, a 13",
        "Bayesian curl: 10 > 10.5, a 10",
        "Croci inverse: 13 > 14, a 13",
        "Hammer curl: 12 > 14, a 15",
        "Spinta, piedi al centro: 120 > 125, a 10",
        "Estensioni delle gambe: 40 > 42, a 12",
      ]
    `)
  })

  it('scompone il carico di un pacco pesi', () => {
    const cables = machineOf('mq0f-crunch')
    expect(splitLoad(6.25, cables)).toEqual({ position: 5, extra: 1.25 })
    expect(splitLoad(7.5, cables)).toEqual({ position: 7.5, extra: 0 })
    expect(splitLoad(13, cables)).toEqual({ position: 10, extra: 3 })
    expect(splitLoad(50, machineOf('mb82-panca-inclinata'))).toBeNull()
  })
})

describe('consiglio sul carico', () => {
  const bench = 'mg05-spinte-orizzontali'

  it('sale quando tutte le serie arrivano al massimo', () => {
    expect(advise(entryOf(bench, [10, 10, 10]))).toEqual({ kind: 'up', changes: [{ from: 70, to: 72.5 }] })
    expect(advise(entryOf(bench, [10, 10, 9]))).toBeNull()
  })

  it('non sale se manca una serie', () => {
    const entry = entryOf(bench, [10, 10, 10])
    entry.sets[2] = { ...entry.sets[2]!, result: null }
    expect(advise(entry)).toBeNull()
  })

  it('tratta il numero singolo come obiettivo', () => {
    const entry = entryOf(bench, [10, 10, 10])
    const single = { ...entry, sets: entry.sets.map(({ load, result }) => ({ target: 10, load, result })) }
    expect(advise(single)).toEqual({ kind: 'up', changes: [{ from: 70, to: 72.5 }] })
  })

  it('chiede qualche ripetizione in più se il salto è grande', () => {
    expect(advise(entryOf('hammer-curl', [12, 12]))).toEqual({ kind: 'wait', changes: [], next: { load: 14, reps: 15 } })
    expect(advise(entryOf('hammer-curl', [15, 15]))).toEqual({ kind: 'up', changes: [{ from: 12, to: 14 }] })
  })

  it('riporta nella scheda il carico usato', () => {
    expect(advise(entryOf(bench, [8, 8, 8], 72.5))).toEqual({ kind: 'used', changes: [{ from: 70, to: 72.5 }] })
    expect(advise(entryOf('mq0f-crunch', [10, 10, 10], 20))).toEqual({ kind: 'used', changes: [{ from: 0, to: 20 }] })
  })

  it('scende dopo due volte sotto il minimo', () => {
    const low = entryOf(bench, [7, 6, 6])
    expect(advise(low)).toBeNull()
    expect(advise(low, [point(low.sets)])).toEqual({ kind: 'down', changes: [{ from: 70, to: 67.5 }] })
    expect(advise(low, [point(entryOf(bench, [10, 10, 10], 65).sets), point(low.sets)])).toEqual({ kind: 'down', changes: [{ from: 70, to: 65 }] })
  })

  it('a corpo libero aggiunge la prima zavorra, senza carico non propone nulla', () => {
    const pullUps = { ...entryOf(bench, [10, 10, 10], 0), exerciseId: 'trazioni-larghe' }
    pullUps.sets = pullUps.sets.map((set) => ({ ...set, load: 0 }))
    expect(advise(pullUps)).toEqual({ kind: 'up', changes: [{ from: 0, to: 2.5 }] })
    expect(advise({ ...pullUps, exerciseId: bench })).toBeNull()
  })
})
