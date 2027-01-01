import type { Plan, PlanItem } from './types'

/** Esercizio, serie, ripetizioni minime e massime, pausa tra le serie e dopo l'esercizio in secondi. */
type Row = [exerciseId: string, sets: number, min: number, max: number, restBetweenSets: number, restAfter: number]

const EXAMPLES: { id: string; name: string; rows: Row[] }[] = [
  {
    id: 'esempio-a',
    name: 'Esempio A',
    rows: [
      ['mg75-spinta-piedi-al-centro', 3, 8, 10, 120, 150],
      ['mg05-spinte-orizzontali', 3, 8, 10, 120, 150],
      ['mg25-rematore-basso-presa-neutra', 3, 8, 10, 120, 150],
      ['mnic-flessioni-delle-gambe', 2, 10, 12, 90, 120],
      ['mq0f-crunch', 2, 10, 12, 60, 120],
    ],
  },
  {
    id: 'esempio-b',
    name: 'Esempio B',
    rows: [
      ['mg85-squat-piedi-al-centro', 3, 8, 10, 120, 150],
      ['mg20-tirate-verticali', 3, 8, 10, 120, 150],
      ['mg15-spinte-inclinate', 3, 8, 10, 120, 150],
      ['mnjc-estensioni-delle-gambe', 2, 10, 12, 90, 120],
      ['hammer-curl', 2, 10, 12, 60, 120],
    ],
  },
]

/** Schede di esempio di un'installazione nuova. Il carico lo sceglie chi le usa. */
export function presetPlans(): Plan[] {
  return EXAMPLES.map(({ id, name, rows }) => ({
    id,
    name,
    items: rows.map(
      ([exerciseId, sets, target, targetMax, restBetweenSets, restAfter], index): PlanItem => ({
        id: `${id}-${index + 1}`,
        exerciseId,
        mode: 'reps',
        askReps: false,
        restBetweenSets,
        restAfter,
        sets: Array.from({ length: sets }, () => ({ target, targetMax, load: 0 })),
      }),
    ),
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
  }))
}
