import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { type Backup, createBackup, readBackup, restoreBackup } from './backup'
import { GymDatabase, list, remove, save } from './db'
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

it('riporta tutti i dati su un altro telefono, al posto di quelli presenti', async () => {
  const [plan] = await list(db.plans)
  await save(db.workouts, { ...startWorkout(plan!, await list(db.exercises), 500), finishedAt: 900 })
  await remove(db.plans, plan!.id)
  await save(other.plans, { name: 'Da sostituire', items: [] })

  const copy = await readBackup(await copyOf(db))
  await restoreBackup(other, copy as Backup)

  expect(await createBackup(other, 1000)).toEqual(await createBackup(db, 1000))
  expect((await list(other.plans)).some(({ name }) => name === 'Da sostituire')).toBe(false)
  expect(await list(other.workouts)).toHaveLength(1)
})

it('aggiorna una copia fatta con una versione precedente', async () => {
  const old = { ...(await createBackup(db, 1000)), version: 9 }
  old.machines = old.machines.map((machine) => (machine.id === 'technogym-pg12' ? { ...machine, loadStep: 2.5 } : machine))
  const copy = (await readBackup(JSON.stringify(old))) as Backup
  expect(copy.version).toBe(db.verno)
  expect(copy.machines).toHaveLength(old.machines.length)
  expect(copy.machines.find(({ id }) => id === 'technogym-pg12')?.loadStep).toBe(1.25)
})

it('rifiuta i file che non sono una copia leggibile', async () => {
  const good = await createBackup(db, 1000)
  expect(await readBackup('ciao')).toBe('invalid')
  expect(await readBackup('{"app":"altro"}')).toBe('invalid')
  expect(await readBackup(JSON.stringify({ ...good, plans: undefined }))).toBe('invalid')
  expect(await readBackup(JSON.stringify({ ...good, workouts: [{ name: 'senza id' }] }))).toBe('invalid')
  expect(await readBackup(JSON.stringify({ ...good, version: good.version + 1 }))).toBe('newer')
})
