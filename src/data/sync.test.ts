import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { changePassword, enter, leave, readAccess } from '../../server/access'
import type { Run } from '../../server/database'
import type { Page } from '../../server/protocol'
import { readRecords, writeRecords } from '../../server/records'
import { createBackup, restoreBackup } from './backup'
import { GymDatabase, list, remove, save } from './db'
import { exercises, machines } from './fixtures'
import { type Remote, RemoteError } from './remote'
import { link, pending, readLink, SyncDatabase, synchronize } from './sync'
import { startWorkout } from './workouts'

const PASSWORD = 'bench press'
let postgres: PGlite
let run: Run
let phones: Phone[]

type Phone = { db: GymDatabase; memory: SyncDatabase; remote: Remote; online: boolean }

const ask = (method: string, body?: unknown, token = '', query = '') =>
  new Request(`http://localhost/${query}`, { method, headers: { Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) })

const newPhone = (): Phone => {
  const phone = { db: new GymDatabase(crypto.randomUUID()), memory: new SyncDatabase(crypto.randomUUID()), online: true } as Phone
  const check = async (response: Promise<Response>) => {
    if (!phone.online) throw new RemoteError('offline')
    const { status } = await response
    if (status >= 400) throw new RemoteError(status === 401 ? 'expired' : status === 409 ? 'outdated' : 'failed', status)
    return response
  }
  const token = async () => (await readLink(phone.memory))!.token
  phone.remote = {
    read: async (after) => (await check(readRecords(ask('GET', undefined, await token(), `?after=${after}`), run))).json() as Promise<Page>,
    write: async (version, records) => void (await check(writeRecords(ask('POST', { version, records }, await token()), run))),
  }
  phones.push(phone)
  return phone
}

async function connected(create = false): Promise<Phone> {
  const phone = newPhone()
  if (create) await phone.db.machines.bulkAdd(machines)
  if (create) await phone.db.exercises.bulkAdd(exercises)
  if (create) await save(phone.db.goals, { id: 'calves', sets: 6 })
  if (create) await save(phone.db.weighings, { id: '2027-01-01', kg: 70 })
  if (create) await save(phone.db.measures, { id: 'height', cm: 175 })
  if (create) for (const name of ['One', 'Two']) await save(phone.db.plans, { name, items: [] })
  const { token } = (await (await enter(ask('POST', { password: PASSWORD, create }), run)).json()) as { token: string }
  await link(phone.memory, token)
  return phone
}

const sync = ({ db, memory, remote }: Phone) => synchronize(db, memory, remote)
const contentOf = async ({ db }: Phone) => {
  const { machines, exercises, plans, workouts, goals, weighings, measures } = await createBackup(db, 0)
  return [machines, exercises, plans, workouts, goals, weighings, measures]
}
const train = async ({ db }: Phone, finishedAt: number | null) => save(db.workouts, { ...startWorkout((await list(db.plans))[0]!, await list(db.exercises), 500), finishedAt })

beforeEach(async () => {
  postgres = new PGlite()
  await postgres.exec(readFileSync('server/schema.sql', 'utf8'))
  run = (...statements) => postgres.transaction(async (tx) => {
    const results = []
    for (const [text, values] of statements) results.push((await tx.query<Record<string, unknown>>(text, values)).rows)
    return results
  })
  phones = []
})
afterEach(async () => {
  for (const { db, memory } of phones) {
    await db.delete()
    await memory.delete()
  }
  await postgres.close()
})

describe('online copy', () => {
  it('brings everything to a new phone', async () => {
    const first = await connected(true)
    await remove(first.db.plans, (await list(first.db.plans))[0]!.id)
    await train(first, 900)
    await sync(first)
    expect(await pending(first.db, first.memory)).toEqual([])

    const second = await connected()
    await sync(second)
    expect(await contentOf(second)).toEqual(await contentOf(first))
    expect(await pending(second.db, second.memory)).toEqual([])
  })

  it('sends later what was done offline, and the most recent change wins', async () => {
    const [a, b] = [await connected(true), await connected()]
    await sync(a)
    await sync(b)
    const [plan, other] = await list(a.db.plans)
    a.online = false
    const workout = await train(a, 900)
    await save(a.db.plans, { ...plan!, name: 'Before' })
    await save(a.db.plans, { ...other!, name: 'Only here' })
    await expect(sync(a)).rejects.toThrow('offline')
    expect(await pending(a.db, a.memory)).toHaveLength(3)

    await new Promise((resolve) => setTimeout(resolve, 5))
    await save(b.db.plans, { ...plan!, name: 'After' })
    await sync(b)
    a.online = true
    await sync(a)
    await sync(b)
    for (const { db } of [a, b]) {
      expect((await db.plans.get(plan!.id))?.name).toBe('After')
      expect((await db.plans.get(other!.id))?.name).toBe('Only here')
      expect(await db.workouts.get(workout.id)).toBeDefined()
    }
  })

  it('keeps the workout in progress on the phone until it ends', async () => {
    const phone = await connected(true)
    const workout = await train(phone, null)
    await sync(phone)
    expect((await postgres.query("select 1 from records where kind = 'workouts'")).rows).toHaveLength(0)
    expect(await pending(phone.db, phone.memory)).toEqual([])
    await save(phone.db.workouts, { ...workout, finishedAt: 900 })
    expect(await pending(phone.db, phone.memory)).toEqual([{ kind: 'workouts', id: workout.id }])
  })

  it('restores a file online too', async () => {
    const [a, b] = [await connected(true), await connected()]
    await sync(a)
    const copy = await createBackup(a.db, 0)
    const [plan] = await list(a.db.plans)
    await save(a.db.plans, { ...plan!, name: 'Changed' })
    const added = await save(a.db.plans, { name: 'Added', items: [] })
    await sync(a)
    await restoreBackup(a.db, copy, Date.now() + 1)
    await sync(a)
    await sync(b)
    expect((await b.db.plans.get(plan!.id))?.name).toBe(plan!.name)
    expect((await list(b.db.plans)).some(({ id }) => id === added.id)).toBe(false)
  })

  it('updates the data sent by an earlier version and stops outdated phones', async () => {
    const old = await connected(true)
    await sync(old)
    const { verno } = old.db
    await postgres.query("update records set version = 16, data = data - 'bodyShare'")
    const fresh = await connected()
    await sync(fresh)
    expect((await fresh.db.exercises.get('plank'))?.bodyShare).toBe(0)
    expect((await postgres.query('select distinct version from records')).rows).toEqual([{ version: verno }])

    await postgres.query("update records set version = $1 where id = 'plank'", [verno + 1])
    await save(old.db.plans, { name: 'Waiting', items: [] })
    await expect(sync(old)).rejects.toThrow('outdated')
    expect((await writeRecords(ask('POST', { version: verno, records: [] }, (await readLink(old.memory))!.token), run)).status).toBe(409)
    expect(await pending(old.db, old.memory)).toHaveLength(1)
  })

  it('receives several pages', async () => {
    const [a, b] = [await connected(true), await connected()]
    for (let i = 0; i < 230; i++) await save(a.db.plans, { name: `Plan ${i}`, items: [] })
    await sync(a)
    await sync(b)
    expect(await b.db.plans.count()).toBe(await a.db.plans.count())
  })
})

describe('access', () => {
  const status = async (password: string, create = false) => (await enter(ask('POST', { password, create }), run)).status

  it('the password is chosen only once', async () => {
    expect(await (await readAccess(run)).json()).toEqual({ created: false })
    expect(await status(PASSWORD)).toBe(403)
    expect(await status('short', true)).toBe(400)
    expect(await status(PASSWORD, true)).toBe(200)
    expect(await status('another password', true)).toBe(409)
    expect(await status('another password')).toBe(403)
    expect(await (await readAccess(run)).json()).toEqual({ created: true })
  })

  it('stops after too many attempts, even with the right password', async () => {
    await status(PASSWORD, true)
    for (let i = 0; i < 10; i++) expect(await status('wrong one')).toBe(403)
    expect(await status(PASSWORD)).toBe(429)
    await postgres.query("update failed_logins set at = at - interval '16 minutes'")
    expect(await status(PASSWORD)).toBe(200)
  })

  it('without a linked phone nothing can be read or written', async () => {
    const phone = await connected(true)
    const { token } = (await readLink(phone.memory))!
    for (const wrong of ['', 'made up']) {
      expect((await readRecords(ask('GET', undefined, wrong), run)).status).toBe(401)
      expect((await writeRecords(ask('POST', { version: 1, records: [] }, wrong), run)).status).toBe(401)
      expect((await changePassword(ask('PUT', { password: 'new password' }, wrong), run)).status).toBe(401)
    }
    expect((await writeRecords(ask('POST', { version: 12, records: [{ kind: 'other', data: { id: 'a', updatedAt: 1 } }] }, token), run)).status).toBe(400)
    await leave(ask('DELETE', undefined, token), run)
    await expect(sync(phone)).rejects.toThrow('expired')
  })

  it('changing the password unlinks the other phones', async () => {
    const [a, b] = [await connected(true), await connected()]
    expect((await changePassword(ask('PUT', { password: 'new password' }, (await readLink(a.memory))!.token), run)).status).toBe(204)
    await sync(a)
    await expect(sync(b)).rejects.toThrow('expired')
    expect(await status(PASSWORD)).toBe(403)
    expect(await status('new password')).toBe(200)
  })
})
