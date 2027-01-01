import { Dexie, type Table } from 'dexie'
import { type Kind, KINDS, type RemoteRecord } from '../../server/protocol'
import { type Backup, upgradeBackup } from './backup'
import type { GymDatabase } from './db'
import { type Remote, RemoteError } from './remote'
import type { Stored, Workout } from './types'
import { isActive } from './workouts'

const BATCH_RECORDS = 100
const BATCH_LENGTH = 1_000_000

type Link = {
  id: 'link'
  token: string
  /** Ultima modifica ricevuta. Null finché i dati online non sono stati letti la prima volta. */
  cursor: number | null
  lastAt: number | null
}

/** A che punto è la copia online. Sta in un database a parte, così non finisce nelle copie dei dati. */
export class SyncDatabase extends Dexie {
  links!: Table<Link, string>
  /** Per ogni record, la modifica che si trova anche online. */
  marks!: Table<{ key: string; updatedAt: number }, string>

  constructor(name = 'gym-copia-online') {
    super(name)
    this.version(1).stores({ links: 'id', marks: 'key' })
  }
}

export const syncDb = new SyncDatabase()

export const readLink = (memory: SyncDatabase) => memory.links.get('link')

export async function link(memory: SyncDatabase, token: string): Promise<void> {
  await memory.transaction('rw', memory.links, memory.marks, async () => {
    await memory.marks.clear()
    await memory.links.put({ id: 'link', token, cursor: null, lastAt: null })
  })
}

export async function unlink(memory: SyncDatabase): Promise<void> {
  await memory.transaction('rw', memory.links, memory.marks, async () => {
    await memory.links.clear()
    await memory.marks.clear()
  })
}

const keyOf = (kind: Kind, id: string) => `${kind}/${id}`

const tableOf = (db: GymDatabase, kind: Kind) => db.table<Stored, string>(kind)

/** Elementi da inviare. L'allenamento in corso aspetta di essere finito. */
export async function pending(db: GymDatabase, memory: SyncDatabase): Promise<{ kind: Kind; id: string }[]> {
  const marks = new Map((await memory.marks.toArray()).map(({ key, updatedAt }) => [key, updatedAt]))
  const active = new Set(await db.workouts.filter(isActive).primaryKeys())
  const found: { kind: Kind; id: string }[] = []
  for (const kind of KINDS) {
    const byDate = tableOf(db, kind).orderBy('updatedAt')
    const [dates, ids] = await db.transaction('r', kind, () => Promise.all([byDate.keys(), byDate.primaryKeys()]))
    ids.forEach((id, index) => {
      if (marks.get(keyOf(kind, id)) !== dates[index] && !(kind === 'workouts' && active.has(id))) found.push({ kind, id })
    })
  }
  return found
}

async function readAll(remote: Remote, after: number) {
  const records: RemoteRecord[] = []
  let page = await remote.read(after)
  records.push(...page.records)
  while (page.more) {
    page = await remote.read(page.cursor)
    records.push(...page.records)
  }
  return { ...page, records }
}

/** Porta alla versione attuale i dati inviati da un'app meno recente. */
async function upgradeRecords(records: RemoteRecord[], version: number): Promise<RemoteRecord[]> {
  const rows = (kind: Kind) => records.filter((record) => record.kind === kind).map(({ data }) => data)
  const backup = { app: 'gym', version, createdAt: 0, ...Object.fromEntries(KINDS.map((kind) => [kind, rows(kind)])) } as unknown as Backup
  const upgraded = await upgradeBackup(backup)
  if (typeof upgraded === 'string') throw new RemoteError('outdated')
  return KINDS.flatMap((kind) => upgraded[kind].map((data) => ({ kind, data })))
}

/**
 * Tiene, di ogni elemento, la modifica più recente. Al primo collegamento di un telefono
 * i dati forniti con l'app e mai toccati lasciano il posto a quelli online.
 */
async function merge(db: GymDatabase, memory: SyncDatabase, records: RemoteRecord[], first: boolean): Promise<void> {
  const equal: { key: string; updatedAt: number }[] = []
  await db.transaction('rw', KINDS, async () => {
    for (const kind of KINDS) {
      const table = tableOf(db, kind)
      const received = records.filter((record) => record.kind === kind).map(({ data }) => data as Stored)
      const present = await table.bulkGet(received.map(({ id }) => id))
      const newer = received.filter(({ updatedAt }, index) => {
        const local = present[index]
        return !local || updatedAt > local.updatedAt || (first && updatedAt === local.updatedAt)
      })
      await table.bulkPut(newer)
      received.forEach(({ id, updatedAt }, index) => {
        if (updatedAt >= (present[index]?.updatedAt ?? 0)) equal.push({ key: keyOf(kind, id), updatedAt })
      })
      if (first && records.length > 0) {
        const online = new Set(received.map(({ id }) => id))
        await table.where('updatedAt').equals(0).and(({ id }) => !online.has(id)).delete()
      }
    }
  })
  await memory.marks.bulkPut(equal)
}

async function send(db: GymDatabase, memory: SyncDatabase, remote: Remote): Promise<void> {
  const waiting = await pending(db, memory)
  let batch: RemoteRecord[] = []
  let length = 0
  const flush = async () => {
    if (batch.length === 0) return
    await remote.write(db.verno, batch)
    await memory.marks.bulkPut(batch.map(({ kind, data }) => ({ key: keyOf(kind, data.id), updatedAt: data.updatedAt })))
    batch = []
    length = 0
  }
  for (const { kind, id } of waiting) {
    const data = await tableOf(db, kind).get(id)
    if (!data || (kind === 'workouts' && isActive(data as Workout))) continue
    const size = JSON.stringify(data).length
    if (batch.length === BATCH_RECORDS || length + size > BATCH_LENGTH) await flush()
    batch.push({ kind, data })
    length += size
  }
  await flush()
}

/** Riceve le modifiche fatte altrove e invia quelle di questo telefono. */
export async function synchronize(db: GymDatabase, memory: SyncDatabase, remote: Remote): Promise<void> {
  await db.open()
  const current = await readLink(memory)
  if (!current) return
  const first = current.cursor === null
  let received = await readAll(remote, current.cursor ?? 0)
  if (received.newest !== null && received.newest > db.verno) throw new RemoteError('outdated')
  if (received.oldest !== null && received.oldest < db.verno) {
    if (!first) received = await readAll(remote, 0)
    received.records = await upgradeRecords(received.records, received.oldest!)
    await merge(db, memory, received.records, first)
    // Online va inviato tutto di nuovo, nella forma attuale.
    await memory.marks.clear()
  } else {
    await merge(db, memory, received.records, first)
  }
  await memory.links.update('link', { cursor: received.cursor })
  await send(db, memory, remote)
  await memory.links.update('link', { lastAt: Date.now() })
}
