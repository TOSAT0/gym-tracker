import type { LoggedSet, Mode, PlannedSet, Session, Workout, WorkoutEntry } from '../data/types'

export type Result = NonNullable<LoggedSet['result']>

const IDLE = { rest: null, timer: null, timed: null }

/** Stato dell'allenamento. Completa quello salvato da versioni precedenti, che non indicava l'esercizio in corso né la serie della pausa. */
export function sessionOf({ session, entries }: Workout): Session {
  const entryId = session?.entryId ?? entries[0]?.id ?? null
  return { ...IDLE, ...session, entryId, activeId: session?.activeId ?? entryId, rest: session?.rest?.set ? session.rest : null }
}

const entryOf = ({ entries }: Workout, entryId: string | null) => entries.find(({ id }) => id === entryId) ?? entries[0]

/** Esercizio mostrato. */
export const currentEntry = (workout: Workout) => entryOf(workout, sessionOf(workout).entryId)

/** Esercizio a cui tocca. */
export const activeEntry = (workout: Workout) => entryOf(workout, sessionOf(workout).activeId)

/** Prima serie da fare, o -1 se sono tutte fatte. */
export const pendingSet = ({ sets }: WorkoutEntry) => sets.findIndex(({ result }) => result === null)

export const doneCount = (sets: LoggedSet[]) => sets.filter(({ result }) => result !== null).length

/** Primo esercizio con serie da fare, partendo da quello indicato e ricominciando dall'inizio. */
export function nextEntry({ entries }: Workout, fromId: string): WorkoutEntry | undefined {
  const from = Math.max(0, entries.findIndex(({ id }) => id === fromId))
  return [...entries.slice(from), ...entries.slice(0, from)].find((entry) => pendingSet(entry) >= 0)
}

const withSession = (workout: Workout, part: Partial<Session>): Workout => ({ ...workout, session: { ...sessionOf(workout), ...part } })

const withEntry = (workout: Workout, entryId: string, change: (entry: WorkoutEntry) => WorkoutEntry): Workout => ({
  ...workout,
  entries: workout.entries.map((entry) => (entry.id === entryId ? change(entry) : entry)),
})

/** Corregge il risultato di una serie senza toccare la pausa in corso. */
export function setResult(workout: Workout, entryId: string, index: number, result: Result): Workout {
  return withEntry(workout, entryId, (entry) => ({ ...entry, sets: entry.sets.map((set, i) => (i === index ? { ...set, result } : set)) }))
}

/** Registra una serie e fa partire la pausa dal momento indicato. L'esercizio mostrato cambia solo a fine pausa. */
export function completeSet(workout: Workout, entryId: string, index: number, result: Result, at: number): Workout {
  const entry = workout.entries.find(({ id }) => id === entryId)
  if (!entry || entry.sets[index]?.result !== null) return workout
  const done = setResult(workout, entryId, index, result)
  const next = nextEntry(done, entryId)
  const seconds = !next ? 0 : next.id === entryId ? entry.restBetweenSets : entry.restAfter
  const activeId = next?.id ?? entryId
  const resting = withSession(done, { ...IDLE, activeId, rest: { startedAt: at, endsAt: at + seconds * 1000, stoppedAt: null, set: { entryId, index } } })
  return seconds > 0 ? resting : endRest(resting)
}

/** Chiude la pausa. Passa all'esercizio a cui tocca, se non se ne sta guardando un altro. */
export function endRest(workout: Workout): Workout {
  const { rest, entryId, activeId } = sessionOf(workout)
  return rest ? withSession(workout, { rest: null, entryId: entryId === rest.set.entryId ? activeId : entryId }) : workout
}

/** Ferma la pausa, o la fa ripartire da dov'era. */
export function toggleRest(workout: Workout, now: number): Workout {
  const { rest } = sessionOf(workout)
  if (!rest) return workout
  if (rest.stoppedAt === null) return rest.endsAt > now ? withSession(workout, { rest: { ...rest, stoppedAt: now } }) : workout
  const delay = now - rest.stoppedAt
  return withSession(workout, { rest: { ...rest, startedAt: rest.startedAt + delay, endsAt: rest.endsAt + delay, stoppedAt: null } })
}

/** Guarda un esercizio senza cambiare quello a cui tocca. */
export const viewEntry = (workout: Workout, entryId: string) => withSession(workout, { entryId })

/** Passa a un altro esercizio. Una pausa già partita continua. Se non ha serie da fare, lo mostra soltanto. */
export function chooseEntry(workout: Workout, entryId: string): Workout {
  const entry = workout.entries.find(({ id }) => id === entryId)
  return entry && pendingSet(entry) >= 0 ? withSession(workout, { entryId, activeId: entryId, timer: null, timed: null }) : viewEntry(workout, entryId)
}

/** Comincia la prossima serie di un esercizio, saltando la pausa. */
export const takeEntry = (workout: Workout, entryId: string) => withSession(workout, { ...IDLE, entryId, activeId: entryId })

/** Riporta una serie tra quelle da fare e chiude la pausa. */
export const reopenSet = (workout: Workout, entryId: string, index: number) =>
  takeEntry(withEntry(workout, entryId, (entry) => ({ ...entry, sets: entry.sets.map((set, i) => (i === index ? { ...set, result: null } : set)) })), entryId)

export const startTimer = (workout: Workout, entryId: string, seconds: number, load: number, now: number) =>
  withSession(workout, { ...IDLE, activeId: entryId, timer: { startedAt: now, endsAt: now + seconds * 1000, load } })

/** Chiude la serie a tempo, fermata prima o arrivata in fondo. Se servono le ripetizioni, resta in attesa di quelle. */
export function stopTimer(workout: Workout, now: number): Workout {
  const { timer } = sessionOf(workout)
  const entry = activeEntry(workout)
  if (!timer || !entry) return workout
  const at = Math.min(now, timer.endsAt)
  const seconds = Math.max(1, Math.round((at - timer.startedAt) / 1000))
  if (entry.askReps) return withSession(workout, { timer: null, timed: { seconds, load: timer.load } })
  return completeSet(workout, entry.id, pendingSet(entry), { reps: null, seconds, load: timer.load }, at)
}

/** Aggiunge un esercizio dopo quello mostrato e passa a quello nuovo. */
export function addEntry(workout: Workout, entry: WorkoutEntry): Workout {
  const position = workout.entries.findIndex(({ id }) => id === sessionOf(workout).entryId) + 1
  return chooseEntry({ ...workout, entries: workout.entries.toSpliced(position, 0, entry) }, entry.id)
}

/** Aggiunge una serie uguale all'ultima. Tocca a lei se l'esercizio era appena finito. */
export function addSet(workout: Workout, entryId: string): Workout {
  const added = withEntry(workout, entryId, (entry) => ({ ...entry, sets: [...entry.sets, { ...entry.sets.at(-1)!, result: null }] }))
  const active = activeEntry(workout)
  const justFinished = sessionOf(workout).rest?.set.entryId === entryId || !active || pendingSet(active) < 0
  return justFinished ? withSession(added, { activeId: entryId }) : added
}

/** Toglie una serie. L'ultima rimasta non si può togliere. */
export function removeSet(workout: Workout, entryId: string, index: number): Workout {
  const entry = workout.entries.find(({ id }) => id === entryId)
  if (!entry || entry.sets.length < 2 || !entry.sets[index]) return workout
  const removed = withEntry(workout, entryId, ({ sets, ...rest }) => ({ ...rest, sets: sets.toSpliced(index, 1) }))
  const { rest, activeId } = sessionOf(workout)
  const next = nextEntry(removed, activeId ?? entryId)
  const session = { activeId: next?.id ?? activeId }
  if (rest?.set.entryId !== entryId || rest.set.index < index) return withSession(removed, session)
  if (rest.set.index === index) return withSession(removed, { ...session, rest: null })
  return withSession(removed, { ...session, rest: { ...rest, set: { entryId, index: rest.set.index - 1 } } })
}

/** Passa da ripetizioni a tempo o viceversa, per tutte le serie. */
export const setMode = (workout: Workout, entryId: string, mode: Mode, target: Pick<PlannedSet, 'target' | 'targetMax'>) =>
  withEntry(workout, entryId, (entry) => ({ ...entry, mode, askReps: false, sets: entry.sets.map(({ load }) => ({ ...target, load, result: null })) }))

const FORGOTTEN_AFTER = 60 * 60 * 1000

/** Chiude l'allenamento. Se era rimasto aperto a lungo, vale l'ora dell'ultima modifica. */
export function finish(workout: Workout, now: number): Workout {
  const finished = { ...workout, finishedAt: now - workout.updatedAt > FORGOTTEN_AFTER ? workout.updatedAt : now }
  delete finished.session
  return finished
}

/**
 * Valori proposti per una serie da fare. Il carico segue quello usato nelle serie prima, se la scheda lo prevedeva uguale.
 * Le ripetizioni di un intervallo e il carico mancante vengono dall'ultima volta.
 */
export function suggest(entry: WorkoutEntry, index: number, last: LoggedSet[]): { amount: number; load: number } {
  const set = entry.sets[index]!
  const before = entry.sets.slice(0, index).findLast(({ result, load }) => result !== null && load === set.load)
  const previous = (last[index] ?? last.at(-1))?.result
  const load = before?.result?.load ?? (set.load || previous?.load || 0)
  const inRange = previous?.reps && previous.load === load && previous.reps >= set.target && previous.reps <= maxReps(set)
  return { amount: entry.mode === 'reps' && inRange ? previous.reps! : set.target, load }
}

const maxReps = ({ target, targetMax }: PlannedSet) => targetMax ?? target

/** Data dell'ultimo allenamento finito per ogni scheda. */
export function lastDoneByPlan(workouts: Workout[]): Map<string, number> {
  const dates = new Map<string, number>()
  for (const { planId, startedAt, finishedAt } of workouts) {
    if (planId && finishedAt !== null) dates.set(planId, Math.max(startedAt, dates.get(planId) ?? 0))
  }
  return dates
}
