import 'fake-indexeddb/auto'
import { Dexie } from 'dexie'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { type Draft, GymDatabase, list, remove, removeMachine, save, saveExercise } from './db'
import type { Exercise, Machine, Plan } from './types'
import { startWorkout } from './workouts'

let db: GymDatabase

beforeEach(() => {
  db = new GymDatabase(`test-${crypto.randomUUID()}`)
})
afterEach(() => db.delete())

const machine: Draft<Machine> = {
  brand: 'Acme',
  model: 'Lat pulldown',
  line: 'Classic',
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
  bodyShare: 0,
  settings: [],
  muscles: [{ muscle: 'lats', level: 'high' }],
  notes: '',
})

it('saves, edits and reads back a machine', async () => {
  const saved = await save(db.machines, machine)
  await save(db.machines, { ...saved, brand: 'Borealis' })
  const all = await list(db.machines)
  expect(all).toHaveLength(1)
  expect(all[0]).toMatchObject({ id: saved.id, brand: 'Borealis', loadStep: machine.loadStep })
})

it('keeps the data after closing', async () => {
  await save(db.machines, machine)
  db.close()
  const reopened = new GymDatabase(db.name)
  expect(await list(reopened.machines)).toHaveLength(1)
  reopened.close()
  await db.open()
})

it('hides deleted items but keeps track of them', async () => {
  const saved = await save(db.machines, machine)
  await remove(db.machines, saved.id)
  expect(await list(db.machines)).toEqual([])
  expect((await db.machines.get(saved.id))?.deletedAt).toBeTypeOf('number')
})

it('prepares a workout that later changes do not affect', async () => {
  const exercise: Exercise = await save(db.exercises, {
    name: 'Overhead',
    equipment: 'machine',
    machineId: 'cables',
    tool: null,
    dumbbellLoad: 'one',
    oneSide: false,
    timeOnly: false,
    bodyShare: 0,
    settings: [],
    muscles: [{ muscle: 'triceps', level: { long: 'high' } }],
    notes: '',
  })
  const item = { id: 'i', exerciseId: exercise.id, mode: 'reps' as const, askReps: false, restBetweenSets: 105, restAfter: 120, sets: [{ target: 15, load: 20 }] }
  const plan: Plan = await save(db.plans, { name: 'Push', items: [item, { ...item, id: 'j', exerciseId: 'deleted' }] })

  const workout = await save(db.workouts, startWorkout(plan, await list(db.exercises), 1000))
  await save(db.exercises, { ...exercise, name: 'Another name', muscles: [] })

  const stored = await db.workouts.get(workout.id)
  expect(stored?.entries).toHaveLength(1)
  expect(stored?.entries[0]).toMatchObject({
    exerciseName: 'Overhead',
    machineId: 'cables',
    muscles: [{ muscle: 'triceps', level: { long: 'high' } }],
    sets: [{ target: 15, load: 20, result: null }],
  })
})

it('starts empty', async () => {
  for (const table of db.tables) expect(await table.count()).toBe(0)
})

it('deletes a machine with its exercises', async () => {
  const saved = await save(db.machines, machine)
  for (const name of ['Lat', 'Pulley']) await save(db.exercises, { ...exercise(name), machineId: saved.id })
  await removeMachine(db, saved.id)
  expect(await list(db.machines)).toEqual([])
  expect(await list(db.exercises)).toEqual([])
})

it('a timed-only exercise loses its reps in the plans', async () => {
  const saved = await save(db.exercises, exercise('Bench'))
  const other = { restBetweenSets: 90, restAfter: 120, sets: [{ target: 8, targetMax: 10, load: 5 }] }
  const plan = await save(db.plans, {
    name: 'Mine',
    items: [
      { id: 'a', exerciseId: saved.id, mode: 'reps', askReps: false, ...other },
      { id: 'b', exerciseId: saved.id, mode: 'time', askReps: true, ...other, sets: [{ target: 60, load: 0 }] },
      { id: 'c', exerciseId: 'other', mode: 'reps', askReps: false, ...other },
    ],
  })
  await saveExercise(db, { ...saved, timeOnly: true })
  expect((await db.plans.get(plan.id))?.items).toMatchObject([
    { mode: 'time', askReps: false, sets: [{ target: 45, load: 5 }] },
    { mode: 'time', askReps: false, sets: [{ target: 60, load: 0 }] },
    { mode: 'reps', sets: other.sets },
  ])
})

it('adds the later tables and fields to older data', async () => {
  const name = `old-${crypto.randomUUID()}`
  const old = new Dexie(name)
  old.version(14).stores({ machines: 'id, updatedAt', exercises: 'id, updatedAt, machineId', plans: 'id, updatedAt', workouts: 'id, updatedAt, startedAt' })
  const { bodyShare: _, ...before } = exercise('Pull-ups')
  await old.table('exercises').add({ ...before, id: 'mine', createdAt: 60, updatedAt: 70, deletedAt: null })
  old.close()
  const upgraded = new GymDatabase(name)
  expect(await upgraded.exercises.get('mine')).toMatchObject({ name: 'Pull-ups', bodyShare: 0, updatedAt: 70 })
  expect(await upgraded.goals.count()).toBe(0)
  await upgraded.delete()
})
