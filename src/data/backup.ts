import { Dexie } from 'dexie'
import { GymDatabase } from './db'
import type { Exercise, Machine, Plan, Stored, Workout } from './types'

const APP = 'gym'
const TABLES = ['machines', 'exercises', 'plans', 'workouts'] as const

/** Tutti i dati, compresi gli elementi segnati come eliminati. */
export type Backup = {
  app: typeof APP
  /** Versione del database da cui viene la copia. */
  version: number
  createdAt: number
  machines: Machine[]
  exercises: Exercise[]
  plans: Plan[]
  workouts: Workout[]
}

export type BackupError = 'invalid' | 'newer'

export async function createBackup(database: GymDatabase, now: number): Promise<Backup> {
  return database.transaction('r', database.tables, async () => ({
    app: APP,
    version: database.verno,
    createdAt: now,
    machines: await database.machines.toArray(),
    exercises: await database.exercises.toArray(),
    plans: await database.plans.toArray(),
    workouts: await database.workouts.toArray(),
  }))
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

/** Legge il testo di una copia e la porta alla versione attuale del database. */
export async function readBackup(text: string): Promise<Backup | BackupError> {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return 'invalid'
  }
  if (!isRecord(data) || data.app !== APP || !Number.isInteger(data.version) || typeof data.createdAt !== 'number') return 'invalid'
  const complete = TABLES.every((name) => {
    const rows = data[name]
    return Array.isArray(rows) && rows.every((row) => isRecord(row) && typeof row.id === 'string' && typeof row.updatedAt === 'number')
  })
  if (!complete) return 'invalid'
  try {
    return await upgradeBackup(data as Backup)
  } catch {
    return 'invalid'
  }
}

/** Passa da un database provvisorio, così una copia vecchia riceve gli stessi aggiornamenti dei dati sul telefono. */
export async function upgradeBackup(backup: Backup): Promise<Backup | BackupError> {
  const name = `copia-${crypto.randomUUID()}`
  const current = new GymDatabase(name)
  if (backup.version > current.verno) return 'newer'
  const old = new Dexie(name)
  old.version(backup.version).stores({
    machines: 'id, updatedAt',
    exercises: 'id, updatedAt, machineId',
    plans: 'id, updatedAt',
    workouts: 'id, updatedAt, startedAt',
  })
  try {
    for (const table of TABLES) await old.table(table).bulkAdd(backup[table])
    old.close()
    return await createBackup(current, backup.createdAt)
  } finally {
    old.close()
    await current.delete()
  }
}

/**
 * Sostituisce tutti i dati con quelli della copia. Se qualcosa non riesce restano quelli di prima.
 * Con la data di adesso il ripristino vale come una modifica, così prende il posto anche dei dati online.
 */
export async function restoreBackup(database: GymDatabase, backup: Backup, now?: number): Promise<void> {
  await database.transaction('rw', database.tables, async () => {
    for (const name of TABLES) {
      const table = database.table<Stored, string>(name)
      const before = new Map((await table.toArray()).map((record) => [record.id, record]))
      const restored: Stored[] = backup[name]
      await table.clear()
      if (now === undefined) {
        await table.bulkAdd(restored)
        continue
      }
      await table.bulkAdd(restored.map((record) => (before.get(record.id)?.updatedAt === record.updatedAt ? record : { ...record, updatedAt: now })))
      for (const { id } of restored) before.delete(id)
      await table.bulkAdd([...before.values()].map((record) => (record.deletedAt === null ? { ...record, updatedAt: now, deletedAt: now } : record)))
    }
  })
}
