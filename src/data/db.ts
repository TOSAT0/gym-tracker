import { Dexie, type Table } from 'dexie'
import { toTimeOnly } from '../lib/plans'
import type { Exercise, Machine, Measure, MuscleGoal, Plan, Stored, Weighing, Workout } from './types'

/** Version since which the tables added later exist. */
export const ADDED_TABLES = { goals: 15, weighings: 16, measures: 16 } as const

export class GymDatabase extends Dexie {
  machines!: Table<Machine, string>
  exercises!: Table<Exercise, string>
  plans!: Table<Plan, string>
  workouts!: Table<Workout, string>
  goals!: Table<MuscleGoal, string>
  weighings!: Table<Weighing, string>
  measures!: Table<Measure, string>

  constructor(name = 'gym') {
    super(name)
    this.version(14).stores({
      machines: 'id, updatedAt',
      exercises: 'id, updatedAt, machineId',
      plans: 'id, updatedAt',
      workouts: 'id, updatedAt, startedAt',
    })
    this.version(15).stores({ goals: 'id, updatedAt' })
    this.version(16).stores({ weighings: 'id, updatedAt', measures: 'id, updatedAt' })
    this.version(17).upgrade((tx) =>
      tx.table<Exercise, string>('exercises').toCollection().modify((exercise) => {
        exercise.bodyShare ??= 0
      }),
    )
  }
}

export const db = new GymDatabase()

export type Draft<T extends Stored> = Omit<T, keyof Stored> & { id?: string }

/** Creates or replaces an item and returns the saved version. */
export async function save<T extends Stored>(table: Table<T, string>, draft: Draft<T>): Promise<T> {
  const now = Date.now()
  const previous = draft.id === undefined ? undefined : await table.get(draft.id)
  const record = {
    ...draft,
    id: draft.id ?? crypto.randomUUID(),
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
    deletedAt: null,
  } as unknown as T
  await table.put(record)
  return record
}

/** Saves an exercise. If it can only be timed, updates the plans that use it. */
export async function saveExercise(db: GymDatabase, draft: Draft<Exercise>): Promise<Exercise> {
  return db.transaction('rw', db.exercises, db.plans, async () => {
    const saved = await save(db.exercises, draft)
    if (!saved.timeOnly) return saved
    const plans = await db.plans.filter(({ deletedAt, items }) => deletedAt === null && items.some(({ exerciseId, mode, askReps }) => exerciseId === saved.id && (mode === 'reps' || askReps))).toArray()
    for (const plan of plans) await save(db.plans, { ...plan, items: plan.items.map((item) => (item.exerciseId === saved.id ? toTimeOnly(item) : item)) })
    return saved
  })
}

export async function remove<T extends Stored>(table: Table<T, string>, id: string): Promise<void> {
  const record = await table.get(id)
  if (!record || record.deletedAt !== null) return
  const now = Date.now()
  await table.put({ ...record, updatedAt: now, deletedAt: now })
}

export async function list<T extends Stored>(table: Table<T, string>): Promise<T[]> {
  return (await table.toArray()).filter((record) => record.deletedAt === null)
}

/** Deletes a machine with its exercises. */
export async function removeMachine(database: GymDatabase, id: string): Promise<void> {
  await database.transaction('rw', database.machines, database.exercises, async () => {
    const linked = await database.exercises.where('machineId').equals(id).toArray()
    for (const { id: exerciseId } of linked) await remove(database.exercises, exerciseId)
    await remove(database.machines, id)
  })
}
