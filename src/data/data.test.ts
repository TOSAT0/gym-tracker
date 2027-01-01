import 'fake-indexeddb/auto'
import { Dexie } from 'dexie'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { type Draft, GymDatabase, list, remove, removeMachine, save, saveExercise } from './db'
import type { Exercise, Machine, Plan } from './types'
import { startWorkout } from './workouts'

let db: GymDatabase

beforeEach(async () => {
  db = new GymDatabase(`test-${crypto.randomUUID()}`)
  await db.machines.clear()
  await db.exercises.clear()
})
afterEach(() => db.delete())

const machine: Draft<Machine> = {
  brand: 'Panatta',
  model: 'Lat pulldown',
  line: 'Fit Evo',
  loadType: 'stack',
  loadStep: 2.5,
  notes: '',
}

const exercise = (name: string): Draft<Exercise> => ({
  name,
  equipment: 'machine',
  machineId: null,
  tool: null,
  dumbbellLoad: 'one',
  oneSide: false,
  timeOnly: false,
  settings: [],
  muscles: [{ muscle: 'lats', level: 'high' }],
  notes: '',
})

it('salva, modifica e rilegge un macchinario', async () => {
  const saved = await save(db.machines, machine)
  await save(db.machines, { ...saved, brand: 'Technogym' })
  const all = await list(db.machines)
  expect(all).toHaveLength(1)
  expect(all[0]).toMatchObject({ id: saved.id, brand: 'Technogym', loadStep: machine.loadStep })
})

it('conserva i dati dopo la chiusura', async () => {
  await save(db.machines, machine)
  db.close()
  const reopened = new GymDatabase(db.name)
  expect(await list(reopened.machines)).toHaveLength(1)
  reopened.close()
  await db.open()
})

it('nasconde gli elementi eliminati ma ne tiene traccia', async () => {
  const saved = await save(db.machines, machine)
  await remove(db.machines, saved.id)
  expect(await list(db.machines)).toEqual([])
  expect((await db.machines.get(saved.id))?.deletedAt).toBeTypeOf('number')
})

it('prepara un allenamento indipendente dalle modifiche successive', async () => {
  const exercise: Exercise = await save(db.exercises, {
    name: 'Overhead',
    equipment: 'machine',
    machineId: 'cavi',
    tool: null,
    dumbbellLoad: 'one',
    oneSide: false,
  timeOnly: false,
  settings: [],
    muscles: [{ muscle: 'triceps', level: { long: 'high' } }],
    notes: '',
  })
  const item = { id: 'i', exerciseId: exercise.id, mode: 'reps' as const, askReps: false, restBetweenSets: 105, restAfter: 120, sets: [{ target: 15, load: 20 }] }
  const plan: Plan = await save(db.plans, { name: 'Push', items: [item, { ...item, id: 'j', exerciseId: 'eliminato' }] })

  const workout = await save(db.workouts, startWorkout(plan, await list(db.exercises), 1000))
  await save(db.exercises, { ...exercise, name: 'Altro nome', muscles: [] })

  const stored = await db.workouts.get(workout.id)
  expect(stored?.entries).toHaveLength(1)
  expect(stored?.entries[0]).toMatchObject({
    exerciseName: 'Overhead',
    machineId: 'cavi',
    muscles: [{ muscle: 'triceps', level: { long: 'high' } }],
    sets: [{ target: 15, load: 20, result: null }],
  })
})

it('parte con macchinari ed esercizi e non ripristina quelli eliminati', async () => {
  const db = new GymDatabase(`nuovo-${crypto.randomUUID()}`)
  expect(await list(db.machines)).toHaveLength(25)
  expect(await list(db.exercises)).toHaveLength(59)
  await removeMachine(db, 'technogym-mg05')
  db.close()
  await db.open()
  expect(await list(db.machines)).toHaveLength(24)
  expect(await list(db.exercises)).toHaveLength(58)
  await db.delete()
})

it('elimina un macchinario con i suoi esercizi', async () => {
  const saved = await save(db.machines, machine)
  for (const name of ['Lat', 'Pulley']) await save(db.exercises, { ...exercise(name), machineId: saved.id })
  await removeMachine(db, saved.id)
  expect(await list(db.machines)).toEqual([])
  expect(await list(db.exercises)).toEqual([])
})

it('parte con due schede di esempio, con esercizi che esistono', async () => {
  const db = new GymDatabase(`schede-${crypto.randomUUID()}`)
  const known = new Set((await list(db.exercises)).map(({ id }) => id))
  const plans = await list(db.plans)
  expect(plans.map(({ name, items }) => [name, items.length])).toEqual([['Esempio A', 5], ['Esempio B', 5]])
  expect(plans.flatMap(({ items }) => items).filter(({ exerciseId }) => !known.has(exerciseId))).toEqual([])
  await db.delete()
})

it('un esercizio solo a tempo perde le ripetizioni nelle schede', async () => {
  const saved = await save(db.exercises, exercise('Panca'))
  const other = { restBetweenSets: 90, restAfter: 120, sets: [{ target: 8, targetMax: 10, load: 5 }] }
  const plan = await save(db.plans, {
    name: 'Mia',
    items: [
      { id: 'a', exerciseId: saved.id, mode: 'reps', askReps: false, ...other },
      { id: 'b', exerciseId: saved.id, mode: 'time', askReps: true, ...other, sets: [{ target: 60, load: 0 }] },
      { id: 'c', exerciseId: 'altro', mode: 'reps', askReps: false, ...other },
    ],
  })
  await saveExercise(db, { ...saved, timeOnly: true })
  expect((await db.plans.get(plan.id))?.items).toMatchObject([
    { mode: 'time', askReps: false, sets: [{ target: 45, load: 5 }] },
    { mode: 'time', askReps: false, sets: [{ target: 60, load: 0 }] },
    { mode: 'reps', sets: other.sets },
  ])
})

describe('aggiornamento dei dati già salvati', () => {
  const stores = { machines: 'id, updatedAt', exercises: 'id, updatedAt, machineId', plans: 'id, updatedAt', workouts: 'id, updatedAt, startedAt' }
  const base = { machineId: null, muscles: [], notes: '', deletedAt: null, equipment: 'machine' }

  async function upgrade(version: number, exercises: object[], machines: object[] = []) {
    const old = new Dexie(`old-${crypto.randomUUID()}`)
    old.version(version).stores(stores)
    await old.table('exercises').bulkAdd(exercises)
    await old.table('machines').bulkAdd(machines)
    old.close()
    return new GymDatabase(old.name)
  }

  it('aggiunge il tipo di carico e lo scatto dove è ancora quello iniziale', async () => {
    const db = await upgrade(8, [], [...['mq0f', 'mb82'].map((code) => ({ ...machine, id: `technogym-${code}`, updatedAt: 0, deletedAt: null })), { ...machine, id: 'technogym-mnjc', loadStep: 10, updatedAt: 60, deletedAt: null }])
    expect(await db.machines.get('technogym-mq0f')).toMatchObject({ loadType: 'stack', loadStep: 2.5 })
    expect(await db.machines.get('technogym-mb82')).toMatchObject({ loadType: 'plates', loadStep: 2.5 })
    expect(await db.machines.get('technogym-mnjc')).toMatchObject({ loadType: 'stack', loadStep: 10 })
    await db.delete()
  })

  it('corregge lo scatto di due macchine dove è ancora quello iniziale', async () => {
    const db = await upgrade(9, [], [2.5, 5].map((loadStep, index) => ({ ...machine, id: ['technogym-pg12', 'technogym-pa05'][index], loadStep, updatedAt: 0, deletedAt: null })))
    expect((await db.machines.get('technogym-pg12'))?.loadStep).toBe(1.25)
    expect((await db.machines.get('technogym-pa05'))?.loadStep).toBe(5)
    await db.delete()
  })

  it('lascia come sono le schede già presenti e non aggiunge quelle di esempio', async () => {
    const old = new Dexie(`old-${crypto.randomUUID()}`)
    old.version(13).stores(stores)
    const plan = { name: 'Mia', items: [{ id: 'a', exerciseId: 'hammer-curl', mode: 'reps', sets: [{ target: 8, targetMax: 12, load: 9 }] }], createdAt: 0, deletedAt: null }
    await old.table('plans').bulkAdd([{ ...plan, id: 'fornita', updatedAt: 0 }, { ...plan, id: 'creata', updatedAt: 60 }])
    old.close()
    const db = new GymDatabase(old.name)
    expect(await db.plans.toArray()).toEqual([{ ...plan, id: 'creata', updatedAt: 60 }, { ...plan, id: 'fornita', updatedAt: 1 }])
    await db.delete()
  })

  it('mette un intervallo dove c’è un numero solo', async () => {
    const old = new Dexie(`old-${crypto.randomUUID()}`)
    old.version(12).stores(stores)
    const item = (exerciseId: string, sets: object[], mode = 'reps') => ({ id: crypto.randomUUID(), exerciseId, mode, sets })
    await old.table('exercises').add({ ...base, id: 'mia-extension', name: 'Estensioni delle gambe', updatedAt: 0, deletedAt: null })
    await old.table('plans').add({
      id: 'mia',
      items: [
        item('mnpp-abduzioni', [{ target: 10, load: 50 }, { target: 9, targetMax: 12, load: 45 }]),
        item('mia-extension', [{ target: 10, targetMax: 10, load: 55 }]),
        item('affondi', [{ target: 12, load: 20 }]),
        item('plank', [{ target: 45, load: 0 }], 'time'),
      ],
      deletedAt: null,
    })
    old.close()
    const db = new GymDatabase(old.name)
    expect((await db.plans.get('mia'))!.items.map(({ sets }) => sets)).toEqual([
      [{ target: 10, targetMax: 13, load: 50 }, { target: 9, targetMax: 12, load: 45 }],
      [{ target: 10, targetMax: 12, load: 55 }],
      [{ target: 10, targetMax: 12, load: 20 }],
      [{ target: 45, load: 0 }],
    ])
    await db.delete()
  })

  it('sposta le regolazioni dal macchinario ai suoi esercizi', async () => {
    const settings = [{ name: 'Sedile', value: '3' }]
    const mine = { ...machine, settings, updatedAt: 60, deletedAt: null }
    const db = await upgrade(
      11,
      [
        { ...base, id: 'uno', name: 'Uno', machineId: 'usata', updatedAt: 70 },
        { ...base, id: 'due', name: 'Due', machineId: 'usata', updatedAt: 70 },
        { ...base, id: 'libero', name: 'Libero', equipment: 'bodyweight', updatedAt: 70 },
      ],
      [
        { ...mine, id: 'usata', notes: '' },
        { ...mine, id: 'vuota', notes: 'Vicino alla porta.' },
      ],
    )
    expect((await db.exercises.bulkGet(['uno', 'due', 'libero'])).map((exercise) => exercise?.settings)).toEqual([settings, settings, []])
    expect(await db.machines.get('usata')).toMatchObject({ notes: '' })
    expect(await db.exercises.get('piegamenti')).toMatchObject({ name: 'Piegamenti', timeOnly: false, settings: [] })
    expect(await db.machines.get('usata')).not.toHaveProperty('settings')
    expect((await db.machines.get('vuota'))?.notes).toBe('Vicino alla porta.\nRegolazioni: Sedile 3.')
    await db.delete()
  })

  it('dalla prima versione aggiunge i campi nuovi', async () => {
    const db = await upgrade(1, [{ ...base, id: 'mio', name: 'Affondi', equipment: 'freeWeights', updatedAt: 70 }], [{ ...machine, id: 'm', updatedAt: 60, deletedAt: null }])
    expect(await db.exercises.get('mio')).toMatchObject({ name: 'Affondi', tool: 'other', oneSide: false, createdAt: 70 })
    expect(await db.machines.get('m')).toMatchObject({ createdAt: 60 })
    await db.delete()
  })

  it('aggiunge i macchinari senza duplicare quelli già inseriti', async () => {
    const mine = { settings: [], loadStep: 5, notes: '', line: '', updatedAt: 60, deletedAt: null }
    const db = await upgrade(3, [], [
      { ...mine, id: 'chest', brand: 'technogym', model: 'Chest press' },
      { ...mine, id: 'altra', brand: 'Technogym', model: 'Row', line: 'Selection 700' },
    ])
    const machines = await list(db.machines)
    expect(machines).toHaveLength(26)
    expect(machines.filter(({ model }) => model.toLowerCase() === 'chest press').map(({ id }) => id)).toEqual(['chest'])
    await db.delete()
  })

  it('toglie i vecchi esercizi e lascia i macchinari come sono', async () => {
    const db = await upgrade(
      4,
      [
        { ...base, id: 'leg-press', name: 'Leg press', machineId: 'm', updatedAt: 0 },
        { ...base, id: 'mio', name: 'Affondi', updatedAt: 70 },
        { ...base, id: 'vecchio', name: 'Squat', updatedAt: 50, deletedAt: 50 },
      ],
      [{ ...machine, id: 'm', updatedAt: 60, deletedAt: null }],
    )
    expect((await list(db.exercises)).map(({ name }) => name).sort()).toEqual([
      'Estensioni del polso',
      'Flessioni del polso',
      'Hammer curl',
      'Piegamenti', 'Plank',
      'Trazioni larghe, presa prona',
      'Trazioni strette, presa supina',
    ])
    expect(await db.exercises.get('mio')).toMatchObject({ name: 'Affondi', deletedAt: expect.any(Number) })
    expect(await db.exercises.get('vecchio')).toMatchObject({ deletedAt: 50 })
    expect((await list(db.machines)).map(({ id }) => id)).toEqual(['m'])
    await db.delete()
  })

  it('aggiunge i nuovi esercizi senza toccare gli altri', async () => {
    const db = await upgrade(
      6,
      [
        { ...base, id: 'trazioni', name: 'Trazioni', equipment: 'bodyweight', updatedAt: 0 },
        { ...base, id: 'plank', name: 'Plank lungo', equipment: 'bodyweight', updatedAt: 70 },
      ],
      [{ ...machine, id: 'technogym-mq0f', brand: 'Technogym', model: 'Cable Tower', line: '', updatedAt: 0, deletedAt: null }],
    )
    const all = await list(db.exercises)
    const ids = all.map(({ id }) => id)
    expect(ids).toEqual(expect.arrayContaining(['mq0f-curl-barra', 'mq0f-crunch', 'manubri-flessioni-polso', 'trazioni-larghe']))
    expect(ids).not.toContain('mq0f-face-pull')
    expect(all.find(({ id }) => id === 'plank')?.name).toBe('Plank lungo')
    expect(all.some(({ id }) => id === 'trazioni')).toBe(false)
    await db.delete()
  })

  it('collega gli esercizi alle macchine presenti e tiene quelli già inseriti', async () => {
    const db = await upgrade(
      5,
      [{ ...base, id: 'mio', name: 'corsa', machineId: 'tappeto', updatedAt: 70 }],
      [
        { ...machine, id: 'tappeto', brand: 'Technogym', model: 'Run rev', line: '', updatedAt: 60, deletedAt: null },
        { ...machine, id: 'technogym-mg05', brand: 'Technogym', model: 'Chest Press', line: 'Pure Strength', updatedAt: 60, deletedAt: 60 },
      ],
    )
    const linked = (await list(db.exercises)).filter(({ machineId }) => machineId !== null)
    expect(linked.map(({ name, machineId }) => [name, machineId]).sort()).toEqual([
      ['Camminata in salita', 'tappeto'],
      ['Camminata', 'tappeto'],
      ['corsa', 'tappeto'],
    ])
    await db.delete()
  })
})
