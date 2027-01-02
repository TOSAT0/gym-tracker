import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { type Backup, createBackup, readBackup, restoreBackup } from './backup'
import { GymDatabase, list, remove, save } from './db'
import { exercises } from './fixtures'
import { startWorkout } from './workouts'

let db: GymDatabase
let other: GymDatabase

beforeEach(() => {
  db = new GymDatabase(`test-${crypto.randomUUID()}`)
  other = new GymDatabase(`test-${crypto.randomUUID()}`)
})
afterEach(async () => {
  await db.delete()
  await other.delete()
})

const copyOf = async (database: GymDatabase) => JSON.stringify(await createBackup(database, 1000))

it('brings all the data to another phone, replacing what is there', async () => {
  const plan = await save(db.plans, { name: 'Mine', items: [] })
  await save(db.workouts, { ...startWorkout(plan, await list(db.exercises), 500), finishedAt: 900 })
  await remove(db.plans, plan.id)
  await save(db.goals, { id: 'calves', sets: 6 })
  await save(db.weighings, { id: '2027-01-01', kg: 70 })
  await save(db.measures, { id: 'height', cm: 175 })
  await save(other.plans, { name: 'To be replaced', items: [] })

  const copy = await readBackup(await copyOf(db))
  await restoreBackup(other, copy as Backup)

  expect(await createBackup(other, 1000)).toEqual(await createBackup(db, 1000))
  expect((await list(other.plans)).some(({ name }) => name === 'To be replaced')).toBe(false)
  expect(await list(other.workouts)).toHaveLength(1)
})

it('updates a copy made with an earlier version', async () => {
  await db.exercises.bulkAdd(exercises)
  const { goals: _, weighings: _weighings, measures: _measures, ...current } = await createBackup(db, 1000)
  const old = { ...current, version: 14, exercises: current.exercises.map(({ bodyShare: _share, ...exercise }) => exercise) }
  const copy = (await readBackup(JSON.stringify(old))) as Backup
  expect(copy.version).toBe(db.verno)
  expect([copy.goals, copy.weighings, copy.measures]).toEqual([[], [], []])
  expect(copy.exercises).toHaveLength(exercises.length)
  expect(copy.exercises.every(({ bodyShare }) => bodyShare === 0)).toBe(true)
})

it('keeps the goals of a copy without weigh-ins', async () => {
  await save(db.goals, { id: 'calves', sets: 6 })
  const { weighings: _, measures: _measures, ...old } = await createBackup(db, 1000)
  const copy = (await readBackup(JSON.stringify({ ...old, version: 15 }))) as Backup
  expect(copy.goals).toHaveLength(1)
  expect(copy.weighings).toEqual([])
})

it('rejects files that are not a readable copy', async () => {
  const good = await createBackup(db, 1000)
  expect(await readBackup('hello')).toBe('invalid')
  expect(await readBackup('{"app":"other"}')).toBe('invalid')
  expect(await readBackup(JSON.stringify({ ...good, plans: undefined }))).toBe('invalid')
  expect(await readBackup(JSON.stringify({ ...good, workouts: [{ name: 'without id' }] }))).toBe('invalid')
  expect(await readBackup(JSON.stringify({ ...good, version: good.version + 1 }))).toBe('newer')
})
