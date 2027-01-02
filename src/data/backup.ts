import { Dexie } from 'dexie'
import { ADDED_TABLES, GymDatabase } from './db'
import type { Exercise, Machine, Measure, MuscleGoal, Plan, Stored, Weighing, Workout } from './types'

const APP = 'gym'
const TABLES = ['machines', 'exercises', 'plans', 'workouts', 'goals', 'weighings', 'measures'] as const

/** Tables that did not exist yet in a given version. */
const missingIn = (version: number) => (Object.keys(ADDED_TABLES) as (keyof typeof ADDED_TABLES)[]).filter((name) => version < ADDED_TABLES[name])

/** All the data, including items marked as deleted. */
export type Backup = {
  app: typeof APP
  /** Database version the copy comes from. */
  version: number
  createdAt: number
  machines: Machine[]
  exercises: Exercise[]
  plans: Plan[]
  workouts: Workout[]
  goals: MuscleGoal[]
  weighings: Weighing[]
  measures: Measure[]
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
    goals: await database.goals.toArray(),
    weighings: await database.weighings.toArray(),
    measures: await database.measures.toArray(),
  }))
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

/** Reads the text of a copy and brings it to the current database version. */
export async function readBackup(text: string): Promise<Backup | BackupError> {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return 'invalid'
  }
  if (!isRecord(data) || data.app !== APP || !Number.isInteger(data.version) || typeof data.createdAt !== 'number') return 'invalid'
  for (const name of missingIn(data.version as number)) data[name] = []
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

/** Goes through a temporary database, so an old copy gets the same updates as the data on the phone. */
export async function upgradeBackup(backup: Backup): Promise<Backup | BackupError> {
  const name = `copy-${crypto.randomUUID()}`
  const current = new GymDatabase(name)
  if (backup.version > current.verno) return 'newer'
  const old = new Dexie(name)
  const missing = missingIn(backup.version)
  const added = Object.keys(ADDED_TABLES).filter((table) => !missing.some((absent) => absent === table))
  old.version(backup.version).stores({
    machines: 'id, updatedAt',
    exercises: 'id, updatedAt, machineId',
    plans: 'id, updatedAt',
    workouts: 'id, updatedAt, startedAt',
    ...Object.fromEntries(added.map((table) => [table, 'id, updatedAt'])),
  })
  try {
    for (const table of TABLES) if (!missing.some((absent) => absent === table)) await old.table(table).bulkAdd(backup[table])
    old.close()
    // Online, these tables may already have data, next to the data of a version without them.
    for (const table of missing) await current.table(table).bulkAdd(backup[table])
    return await createBackup(current, backup.createdAt)
  } finally {
    old.close()
    await current.delete()
  }
}

/**
 * Replaces all the data with the copy's. If something fails, the previous data stays.
 * With the current date the restore counts as a change, so it also replaces the online data.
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
