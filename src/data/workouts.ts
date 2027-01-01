import type { LoadChange } from '../rules/progression'
import { db, save, type Draft } from './db'
import type { Exercise, Plan, PlanItem, PlannedSet, Workout, WorkoutEntry } from './types'

export function newEntry(item: PlanItem, exercise: Exercise): WorkoutEntry {
  return {
    ...item,
    id: crypto.randomUUID(),
    itemId: item.id,
    exerciseName: exercise.name,
    machineId: exercise.machineId,
    muscles: exercise.muscles,
    sets: item.sets.map((set) => ({ ...set, result: null })),
  }
}

/** Prepara l'allenamento da una scheda, o vuoto senza scheda. Gli esercizi eliminati nel frattempo vengono saltati. */
export function startWorkout(plan: Plan | null, exercises: Exercise[], now: number): Draft<Workout> {
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]))
  const entries = (plan?.items ?? []).flatMap((item) => {
    const exercise = byId.get(item.exerciseId)
    return exercise ? newEntry(item, exercise) : []
  })
  return {
    planId: plan?.id ?? null,
    name: plan?.name ?? 'Allenamento libero',
    startedAt: now,
    finishedAt: null,
    session: { entryId: entries[0]?.id ?? null, activeId: entries[0]?.id ?? null, rest: null, timer: null, timed: null },
    entries,
  }
}

export const isActive = ({ finishedAt, deletedAt }: Workout) => finishedAt === null && deletedAt === null

export async function activeWorkout(): Promise<Workout | undefined> {
  return db.workouts.filter(isActive).first()
}

/** Avvia un allenamento, se non ce n'è già uno in corso. */
export async function begin(plan: Plan | null): Promise<void> {
  await db.transaction('rw', db.workouts, db.exercises, async () => {
    if (await activeWorkout()) return
    const exercises = (await db.exercises.toArray()).filter(({ deletedAt }) => deletedAt === null)
    await save(db.workouts, startWorkout(plan, exercises, Date.now()))
  })
}

/** Applica una modifica alla versione più recente dell'allenamento in corso. */
export async function updateActive(change: (workout: Workout) => Workout): Promise<void> {
  await db.transaction('rw', db.workouts, async () => {
    const workout = await activeWorkout()
    if (!workout) return
    const next = change(workout)
    if (next !== workout) await db.workouts.put({ ...next, updatedAt: Date.now() })
  })
}

/** Esercizio della scheda da cui viene quello dell'allenamento, se c'è ancora. */
export const planItemOf = (plan: Plan | undefined, { itemId, exerciseId }: WorkoutEntry) =>
  plan?.items.find((item) => (itemId === undefined ? item.exerciseId === exerciseId : item.id === itemId))

/** Cambia le serie di un esercizio nella scheda. */
export async function updatePlanSets(planId: string, itemId: string, change: (sets: PlannedSet[]) => PlannedSet[]): Promise<void> {
  await db.transaction('rw', db.plans, async () => {
    const plan = await db.plans.get(planId)
    if (!plan || plan.deletedAt !== null) return
    await save(db.plans, { ...plan, items: plan.items.map((item) => (item.id === itemId ? { ...item, sets: change(item.sets) } : item)) })
  })
}

/** Porta i carichi nuovi in tutte le schede che hanno l'esercizio con il carico di prima. */
export async function updatePlanLoads(updates: { exerciseId: string; changes: LoadChange[] }[]): Promise<void> {
  await db.transaction('rw', db.plans, async () => {
    for (const plan of await db.plans.filter(({ deletedAt }) => deletedAt === null).toArray()) {
      const items = plan.items.map((item) => withLoads(item, updates.find(({ exerciseId }) => exerciseId === item.exerciseId)?.changes ?? []))
      if (items.some((item, index) => item !== plan.items[index])) await save(db.plans, { ...plan, items })
    }
  })
}

export function withLoads(item: PlanItem, changes: LoadChange[]): PlanItem {
  if (!item.sets.some(({ load }) => changes.some(({ from }) => from === load))) return item
  return { ...item, sets: item.sets.map((set) => ({ ...set, load: changes.find(({ from }) => from === set.load)?.to ?? set.load })) }
}

/** Ricomincia un allenamento già fatto, con gli stessi esercizi e i carichi usati allora. */
export async function repeat({ name, entries }: Workout): Promise<void> {
  await db.transaction('rw', db.workouts, async () => {
    if (await activeWorkout()) return
    const again = entries.map((entry) => ({ ...entry, id: crypto.randomUUID(), sets: entry.sets.map(({ result, ...set }) => ({ ...set, load: result?.load ?? set.load, result: null })) }))
    const first = again[0]?.id ?? null
    await save(db.workouts, { planId: null, name, startedAt: Date.now(), finishedAt: null, session: { entryId: first, activeId: first, rest: null, timer: null, timed: null }, entries: again })
  })
}
