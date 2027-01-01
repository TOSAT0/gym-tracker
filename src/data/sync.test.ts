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
import { type Remote, RemoteError } from './remote'
import { link, pending, readLink, SyncDatabase, synchronize } from './sync'
import { startWorkout } from './workouts'

const PASSWORD = 'panca piana'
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
  const { token } = (await (await enter(ask('POST', { password: PASSWORD, create }), run)).json()) as { token: string }
  await link(phone.memory, token)
  return phone
}

const sync = ({ db, memory, remote }: Phone) => synchronize(db, memory, remote)
const contentOf = async ({ db }: Phone) => {
  const { machines, exercises, plans, workouts } = await createBackup(db, 0)
  return [machines, exercises, plans, workouts]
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

describe('copia online', () => {
  it('riporta tutto su un telefono nuovo, al posto dei dati forniti', async () => {
    const first = await connected(true)
    const [machine] = await list(first.db.machines)
    await first.db.machines.delete(machine!.id)
    await remove(first.db.plans, (await list(first.db.plans))[0]!.id)
    await train(first, 900)
    await sync(first)
    expect(await pending(first.db, first.memory)).toEqual([])

    const second = await connected()
    await sync(second)
    expect(await contentOf(second)).toEqual(await contentOf(first))
    expect(await pending(second.db, second.memory)).toEqual([])
  })

  it('invia dopo ciò che è stato fatto senza rete, e vale la modifica più recente', async () => {
    const [a, b] = [await connected(true), await connected()]
    await sync(a)
    await sync(b)
    const [plan, other] = await list(a.db.plans)
    a.online = false
    const workout = await train(a, 900)
    await save(a.db.plans, { ...plan!, name: 'Prima' })
    await save(a.db.plans, { ...other!, name: 'Solo qui' })
    await expect(sync(a)).rejects.toThrow('offline')
    expect(await pending(a.db, a.memory)).toHaveLength(3)

    await new Promise((resolve) => setTimeout(resolve, 5))
    await save(b.db.plans, { ...plan!, name: 'Dopo' })
    await sync(b)
    a.online = true
    await sync(a)
    await sync(b)
    for (const { db } of [a, b]) {
      expect((await db.plans.get(plan!.id))?.name).toBe('Dopo')
      expect((await db.plans.get(other!.id))?.name).toBe('Solo qui')
      expect(await db.workouts.get(workout.id)).toBeDefined()
    }
  })

  it('tiene sul telefono l’allenamento in corso finché non finisce', async () => {
    const phone = await connected(true)
    const workout = await train(phone, null)
    await sync(phone)
    expect((await postgres.query("select 1 from records where kind = 'workouts'")).rows).toHaveLength(0)
    expect(await pending(phone.db, phone.memory)).toEqual([])
    await save(phone.db.workouts, { ...workout, finishedAt: 900 })
    expect(await pending(phone.db, phone.memory)).toEqual([{ kind: 'workouts', id: workout.id }])
  })

  it('ripristina un file anche online', async () => {
    const [a, b] = [await connected(true), await connected()]
    await sync(a)
    const copy = await createBackup(a.db, 0)
    const [plan] = await list(a.db.plans)
    await save(a.db.plans, { ...plan!, name: 'Cambiata' })
    const added = await save(a.db.plans, { name: 'Aggiunta', items: [] })
    await sync(a)
    await restoreBackup(a.db, copy, Date.now() + 1)
    await sync(a)
    await sync(b)
    expect((await b.db.plans.get(plan!.id))?.name).toBe(plan!.name)
    expect((await list(b.db.plans)).some(({ id }) => id === added.id)).toBe(false)
  })

  it('aggiorna i dati inviati da una versione precedente e ferma i telefoni non aggiornati', async () => {
    const old = await connected(true)
    await sync(old)
    const { verno } = old.db
    await postgres.query("update records set version = 9, data = data || '{\"loadStep\": 2.5}' where id = 'technogym-pg12'")
    await postgres.query('update records set version = 9')
    const fresh = await connected()
    await sync(fresh)
    expect((await fresh.db.machines.get('technogym-pg12'))?.loadStep).toBe(1.25)
    expect((await postgres.query('select distinct version from records')).rows).toEqual([{ version: verno }])

    await postgres.query("update records set version = $1 where id = 'plank'", [verno + 1])
    await save(old.db.plans, { name: 'In attesa', items: [] })
    await expect(sync(old)).rejects.toThrow('outdated')
    expect((await writeRecords(ask('POST', { version: verno, records: [] }, (await readLink(old.memory))!.token), run)).status).toBe(409)
    expect(await pending(old.db, old.memory)).toHaveLength(1)
  })

  it('riceve più pagine', async () => {
    const [a, b] = [await connected(true), await connected()]
    for (let i = 0; i < 230; i++) await save(a.db.plans, { name: `Scheda ${i}`, items: [] })
    await sync(a)
    await sync(b)
    expect(await b.db.plans.count()).toBe(await a.db.plans.count())
  })
})

describe('accesso', () => {
  const status = async (password: string, create = false) => (await enter(ask('POST', { password, create }), run)).status

  it('la password si sceglie una volta sola', async () => {
    expect(await (await readAccess(run)).json()).toEqual({ created: false })
    expect(await status(PASSWORD)).toBe(403)
    expect(await status('corta', true)).toBe(400)
    expect(await status(PASSWORD, true)).toBe(200)
    expect(await status('un’altra password', true)).toBe(409)
    expect(await status('un’altra password')).toBe(403)
    expect(await (await readAccess(run)).json()).toEqual({ created: true })
  })

  it('si ferma dopo troppi tentativi, anche con la password giusta', async () => {
    await status(PASSWORD, true)
    for (let i = 0; i < 10; i++) expect(await status('sbagliata')).toBe(403)
    expect(await status(PASSWORD)).toBe(429)
    await postgres.query("update failed_logins set at = at - interval '16 minutes'")
    expect(await status(PASSWORD)).toBe(200)
  })

  it('senza un telefono collegato non si legge né si scrive', async () => {
    const phone = await connected(true)
    const { token } = (await readLink(phone.memory))!
    for (const wrong of ['', 'inventato']) {
      expect((await readRecords(ask('GET', undefined, wrong), run)).status).toBe(401)
      expect((await writeRecords(ask('POST', { version: 1, records: [] }, wrong), run)).status).toBe(401)
      expect((await changePassword(ask('PUT', { password: 'nuova password' }, wrong), run)).status).toBe(401)
    }
    expect((await writeRecords(ask('POST', { version: 12, records: [{ kind: 'altro', data: { id: 'a', updatedAt: 1 } }] }, token), run)).status).toBe(400)
    await leave(ask('DELETE', undefined, token), run)
    await expect(sync(phone)).rejects.toThrow('expired')
  })

  it('cambiando password gli altri telefoni si scollegano', async () => {
    const [a, b] = [await connected(true), await connected()]
    expect((await changePassword(ask('PUT', { password: 'nuova password' }, (await readLink(a.memory))!.token), run)).status).toBe(204)
    await sync(a)
    await expect(sync(b)).rejects.toThrow('expired')
    expect(await status(PASSWORD)).toBe(403)
    expect(await status('nuova password')).toBe(200)
  })
})
