import type { HeadId, MuscleId } from './muscles'

/** Campi comuni. Chi viene eliminato resta segnato, così la copia online può allinearsi. */
export type Stored = {
  id: string
  createdAt: number
  updatedAt: number
  deletedAt: number | null
}

export type Setting = { name: string; value: string }

/** Pacco pesi, dischi da caricare, oppure senza carico come un tapis roulant. */
export type LoadType = 'stack' | 'plates' | 'none'

export type Machine = Stored & {
  brand: string
  model: string
  line: string
  loadType: LoadType
  /** Di quanto può salire il carico ogni volta, in kg. */
  loadStep: number
  notes: string
}

export type ActivationLevel = 'low' | 'medium' | 'high'

/** Un solo livello se il muscolo lavora tutto allo stesso modo, altrimenti il livello dei fasci coinvolti. */
export type MuscleTarget = {
  [M in MuscleId]: {
    muscle: M
    level: ActivationLevel | ([HeadId<M>] extends [never] ? never : Partial<Record<HeadId<M>, ActivationLevel>>)
  }
}[MuscleId]

export type Equipment = 'machine' | 'freeWeights' | 'bodyweight' | 'cardio'

export type Tool = 'dumbbells' | 'barbell' | 'other'

export type Exercise = Stored & {
  name: string
  equipment: Equipment
  /** Null se l'esercizio non usa macchine o se la macchina non è ancora stata scelta. */
  machineId: string | null
  /** Attrezzo degli esercizi con i pesi, null per gli altri. */
  tool: Tool | null
  /** Con i manubri, se il carico segnato è di uno solo o la somma dei due. */
  dumbbellLoad: 'one' | 'both'
  /** Un lato alla volta: carico e ripetizioni sono di un solo lato. */
  oneSide: boolean
  /** Si tiene una posizione, come nel plank: conta solo il tempo, senza ripetizioni. */
  timeOnly: boolean
  /** Come si imposta la macchina per questo esercizio. */
  settings: Setting[]
  muscles: MuscleTarget[]
  notes: string
}

/** "reps": si contano le ripetizioni. "time": la serie dura un tempo stabilito. */
export type Mode = 'reps' | 'time'

export type PlannedSet = {
  /** Ripetizioni o secondi, secondo la modalità dell'esercizio. */
  target: number
  /** Massimo dell'intervallo di ripetizioni, se "target" è solo il minimo. */
  targetMax?: number
  /** In kg. Zero se non serve. */
  load: number
}

type Prescription = {
  exerciseId: string
  mode: Mode
  /** Negli esercizi a tempo, chiede quante ripetizioni sono state fatte. */
  askReps: boolean
  /** Pause in secondi. */
  restBetweenSets: number
  restAfter: number
}

export type PlanItem = Prescription & { id: string; sets: PlannedSet[] }

export type Plan = Stored & { name: string; items: PlanItem[] }

export type LoggedSet = PlannedSet & {
  /** Valori ottenuti. Null finché la serie non è fatta. */
  result: { reps: number | null; seconds: number | null; load: number } | null
}

/** Nome, macchina e muscoli sono copiati, così lo storico non cambia se l'esercizio viene modificato. */
export type WorkoutEntry = Prescription & {
  id: string
  /** Esercizio della scheda da cui viene. Manca negli allenamenti registrati prima che esistesse. */
  itemId?: string
  exerciseName: string
  machineId: string | null
  muscles: MuscleTarget[]
  sets: LoggedSet[]
}

export type Countdown = { startedAt: number; endsAt: number }

/** A che punto è un allenamento in corso. Salvato a ogni passo, per riprendere se l'app si chiude. */
export type Session = {
  /** Esercizio mostrato. Null se l'elenco è vuoto. */
  entryId: string | null
  /** Esercizio a cui tocca, anche mentre se ne guarda un altro. */
  activeId: string | null
  /** Pausa in corso, dopo la serie indicata. */
  rest: (Countdown & { stoppedAt: number | null; set: { entryId: string; index: number } }) | null
  /** Serie a tempo avviata, con il carico scelto prima di partire. */
  timer: (Countdown & { load: number }) | null
  /** Serie a tempo finita, in attesa delle ripetizioni. */
  timed: { seconds: number; load: number } | null
}

export type Workout = Stored & {
  planId: string | null
  name: string
  startedAt: number
  finishedAt: number | null
  /** Presente solo finché l'allenamento è in corso. */
  session?: Session
  entries: WorkoutEntry[]
}
