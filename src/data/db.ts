import { Dexie, type Table, type Transaction } from 'dexie'
import { toTimeOnly, withRange } from '../lib/plans'
import { sameName } from '../lib/text'
import { presetPlans } from './presetPlans'
import { presetExercises, presetMachines } from './presets'
import type { Exercise, Machine, Plan, Setting, Stored, Workout } from './types'

/** La linea può mancare nelle macchine inserite a mano. */
const isSameMachine = (machine: Machine, preset: Machine) =>
  sameName(machine.brand, preset.brand) && sameName(machine.model, preset.model) && (!machine.line || sameName(machine.line, preset.line))

const ADDED_IN_7 = [
  'mq0f-curl-barra',
  'mq0f-curl-inverso-barra',
  'mq0f-flessioni-polso',
  'mq0f-estensioni-polso',
  'mq0f-crunch',
  'manubri-estensioni-polso',
  'manubri-flessioni-polso',
  'trazioni-larghe',
  'trazioni-strette',
]

/** Macchina dell'utente che corrisponde a una di quelle fornite. */
const findMachine = (machines: Machine[], preset: Machine | undefined) =>
  preset && (machines.find(({ id }) => id === preset.id) ?? machines.find((candidate) => isSameMachine(candidate, preset)))

/** Aggiunge gli esercizi alle macchine presenti, saltando quelli che ci sono già con lo stesso nome. */
async function addPresetExercises(tx: Transaction, presets: Exercise[]): Promise<void> {
  const exercises = tx.table<Exercise, string>('exercises')
  const machines = (await tx.table<Machine, string>('machines').toArray()).filter(({ deletedAt }) => deletedAt === null)
  const present = (await exercises.toArray()).filter(({ deletedAt }) => deletedAt === null)
  const machinePresets = new Map(presetMachines().map((preset) => [preset.id, preset]))
  const missing = presets.flatMap((exercise) => {
    const preset = exercise.machineId === null ? undefined : machinePresets.get(exercise.machineId)
    const machine = findMachine(machines, preset)
    if (preset && !machine) return []
    const machineId = machine?.id ?? null
    return present.some((other) => other.machineId === machineId && sameName(other.name, exercise.name)) ? [] : [{ ...exercise, machineId }]
  })
  await exercises.bulkPut(missing)
}

/** Aggiunge alle macchine il tipo di carico, con lo scatto dove è ancora quello iniziale. */
async function addLoadTypes(tx: Transaction): Promise<void> {
  const machines = tx.table<Machine, string>('machines')
  const present = (await machines.toArray()).filter(({ deletedAt }) => deletedAt === null)
  await machines.toCollection().modify({ loadType: 'stack' })
  for (const preset of presetMachines()) {
    const machine = findMachine(present, preset)
    if (machine) await machines.update(machine.id, { loadType: preset.loadType, loadStep: machine.loadStep === 2.5 ? preset.loadStep : machine.loadStep })
  }
}

/** Le regolazioni passano dal macchinario ai suoi esercizi. Se non ne ha, restano scritte nelle note. */
async function moveSettings(tx: Transaction): Promise<void> {
  const settings = new Map<string, Setting[]>()
  const used = new Set((await tx.table<Exercise, string>('exercises').toArray()).filter(({ deletedAt }) => deletedAt === null).map(({ machineId }) => machineId))
  await tx.table<Machine & { settings?: Setting[] }, string>('machines').toCollection().modify((machine) => {
    const own = machine.settings ?? []
    settings.set(machine.id, own)
    if (own.length > 0 && !used.has(machine.id)) {
      machine.notes = [machine.notes, `Regolazioni: ${own.map(({ name, value }) => `${name} ${value}`).join(', ')}.`].filter(Boolean).join('\n')
    }
    delete machine.settings
  })
  await tx.table<Exercise, string>('exercises').toCollection().modify((exercise) => {
    exercise.timeOnly = exercise.id === 'plank'
    exercise.settings = structuredClone(settings.get(exercise.machineId ?? '') ?? [])
  })
}

/** Nelle schede il plank era a ripetizioni: diventa a tempo. */
async function timePlank(tx: Transaction): Promise<void> {
  await tx.table<Plan, string>('plans').toCollection().modify((plan) => {
    plan.items = plan.items.map((item) => (item.exerciseId === 'plank' ? toTimeOnly(item) : item))
  })
}

/** Intervalli da mettere dove c'è un numero solo di ripetizioni. */
const RANGES: [min: number, max: number, exerciseIds: string[]][] = [
  [6, 8, ['mb82-panca-inclinata', 'pg12-rematore-a-gomiti-larghi', 'mg85-squat-piedi-al-centro']],
  [8, 10, ['mg05-spinte-orizzontali', 'mg35-spinte-sopra-la-testa', 'mg20-tirate-verticali', '1fw003-tirate-dallalto-presa-neutra', 'mnwp-rematore-seduto-con-triangolo', 'mq0f-bayesian-curl', 'mg75-spinta-piedi-al-centro', 'mg87-stacchi-a-gambe-tese', 'mnmc-flessioni-delle-gambe']],
  [8, 12, ['hammer-curl']],
  [10, 12, ['mnjc-estensioni-delle-gambe']],
  [10, 13, ['1fw043-croci', 'mnnc-croci-inverse', 'mq0f-alzate-laterali', 'mq0f-estensioni-sopra-la-testa', 'mq0f-push-down-con-la-barra', 'mq0f-crunch', 'pa05-iperestensioni', 'mnqp-adduzioni', 'mnpp-abduzioni', 'mb82-calf-in-piedi']],
  [12, 15, ['mq0f-flessioni-polso', 'mq0f-estensioni-polso']],
]

/** Dove c'è un numero solo di ripetizioni mette l'intervallo di quell'esercizio, cercato anche per nome. Per gli altri il numero diventa il massimo. */
async function addRanges(tx: Transaction): Promise<void> {
  const names = new Map((await tx.table<Exercise, string>('exercises').toArray()).map(({ id, name }) => [id, name]))
  const presetNames = new Map(presetExercises().map(({ id, name }) => [id, name]))
  const rangeOf = (exerciseId: string) => {
    const name = names.get(exerciseId)
    return RANGES.find(([, , ids]) => ids.includes(exerciseId)) ?? RANGES.find(([, , ids]) => name !== undefined && ids.some((id) => sameName(presetNames.get(id) ?? '', name)))
  }
  await tx.table<Plan, string>('plans').toCollection().modify((plan) => {
    for (const item of plan.items) {
      if (item.mode !== 'reps') continue
      const range = rangeOf(item.exerciseId)
      item.sets = item.sets.map((set) => {
        if (set.targetMax !== undefined && set.targetMax > set.target) return set
        return range ? { ...set, target: range[0], targetMax: range[1] } : withRange([{ target: set.target, load: set.load }], true)[0]!
      })
    }
  })
}

/** Le schede già presenti valgono come create dall'utente: solo quelle di esempio, con data zero, possono lasciare il posto ai dati online. */
async function keepPlans(tx: Transaction): Promise<void> {
  await tx.table<Plan, string>('plans').where('updatedAt').equals(0).modify({ updatedAt: 1 })
}

/** Corregge lo scatto di due macchine, dove è ancora quello iniziale. */
async function correctSteps(tx: Transaction): Promise<void> {
  const machines = tx.table<Machine, string>('machines')
  const present = (await machines.toArray()).filter(({ deletedAt }) => deletedAt === null)
  for (const preset of presetMachines().filter(({ loadStep }) => loadStep === 1.25)) {
    const machine = findMachine(present, preset)
    if (machine?.loadStep === 2.5) await machines.update(machine.id, { loadStep: 1.25 })
  }
}

export class GymDatabase extends Dexie {
  machines!: Table<Machine, string>
  exercises!: Table<Exercise, string>
  plans!: Table<Plan, string>
  workouts!: Table<Workout, string>

  constructor(name = 'gym') {
    super(name)
    this.version(1).stores({
      machines: 'id, updatedAt',
      exercises: 'id, updatedAt, machineId',
      plans: 'id, updatedAt',
      workouts: 'id, updatedAt, startedAt',
    })
    this.version(2).upgrade(async (tx) => {
      await tx.table('exercises').toCollection().modify((exercise: Exercise) => {
        exercise.createdAt = exercise.updatedAt
        exercise.tool = exercise.equipment === 'freeWeights' ? 'other' : null
        exercise.dumbbellLoad = 'one'
        exercise.oneSide = false
      })
      for (const name of ['machines', 'plans', 'workouts']) {
        await tx.table(name).toCollection().modify((record: Stored) => {
          record.createdAt = record.updatedAt
        })
      }
    })
    this.version(4).upgrade(async (tx) => {
      const machines = tx.table<Machine, string>('machines')
      const present = (await machines.toArray()).filter(({ deletedAt }) => deletedAt === null)
      await machines.bulkPut(presetMachines().filter((preset) => !present.some((machine) => isSameMachine(machine, preset))))
    })
    // Gli esercizi si scelgono di nuovo, partendo dai macchinari. Quelli inseriti o modificati restano segnati come eliminati.
    this.version(5).upgrade(async (tx) => {
      const exercises = tx.table<Exercise, string>('exercises')
      await exercises.filter(({ updatedAt }) => updatedAt === 0).delete()
      const now = Date.now()
      await exercises.toCollection().modify((exercise) => {
        if (exercise.deletedAt !== null) return
        exercise.updatedAt = now
        exercise.deletedAt = now
      })
    })
    this.version(6).upgrade((tx) => addPresetExercises(tx, presetExercises()))
    this.version(7).upgrade(async (tx) => {
      await addPresetExercises(tx, presetExercises().filter(({ id }) => ADDED_IN_7.includes(id)))
      const now = Date.now()
      await tx.table<Exercise, string>('exercises').where('id').equals('trazioni').modify({ updatedAt: now, deletedAt: now })
    })
    this.version(9).upgrade(addLoadTypes)
    this.version(10).upgrade(correctSteps)
    this.version(12).upgrade(async (tx) => {
      await addPresetExercises(tx, presetExercises().filter(({ id }) => id === 'piegamenti'))
      await moveSettings(tx)
      await timePlank(tx)
    })
    this.version(13).upgrade(addRanges)
    this.version(14).upgrade(keepPlans)
    this.on('populate', async (tx) => {
      await tx.table('machines').bulkAdd(presetMachines())
      await tx.table('exercises').bulkAdd(presetExercises())
      await tx.table('plans').bulkAdd(presetPlans())
    })
  }
}

export const db = new GymDatabase()

export type Draft<T extends Stored> = Omit<T, keyof Stored> & { id?: string }

/** Crea o sostituisce un elemento e restituisce la versione salvata. */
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

/** Salva un esercizio. Se si misura solo a tempo, allinea le schede che lo usano. */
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

/** Elimina un macchinario con i suoi esercizi. */
export async function removeMachine(database: GymDatabase, id: string): Promise<void> {
  await database.transaction('rw', database.machines, database.exercises, async () => {
    const linked = await database.exercises.where('machineId').equals(id).toArray()
    for (const { id: exerciseId } of linked) await remove(database.exercises, exerciseId)
    await remove(database.machines, id)
  })
}
