import type { Exercise, Machine } from '../data/types'

const DEFAULT_STEP = 2.5

const round = (kg: number) => Math.round(kg * 100) / 100

/** Primo multiplo dello scatto oltre il carico, nella direzione indicata. */
function nextMultiple(load: number, step: number, direction: 1 | -1): number {
  const position = round(load / step)
  return round((direction === 1 ? Math.floor(position) + 1 : Math.ceil(position) - 1) * step)
}

/** I manubri salgono di 1 kg fino a 10 kg, di 2 kg oltre. */
const dumbbellStep = (load: number, direction: 1 | -1) => (load > 10 || (load === 10 && direction === 1) ? 2 : 1)

/**
 * Carico successivo o precedente che l'attrezzo permette davvero. Un peso aggiunto a mano non sposta le posizioni:
 * con uno scatto di 2,5, dopo 6,25 vengono 7,5 e 5.
 */
export function nextLoad(load: number, direction: 1 | -1, exercise?: Exercise, machine?: Machine): number {
  if (machine || exercise?.tool !== 'dumbbells') return Math.max(0, nextMultiple(load, machine?.loadStep ?? DEFAULT_STEP, direction))
  const count = exercise.dumbbellLoad === 'both' ? 2 : 1
  const each = load / count
  return Math.max(0, round(nextMultiple(each, dumbbellStep(each, direction), direction) * count))
}
