import type { Exercise, Machine } from '../data/types'

const DEFAULT_STEP = 2.5

const round = (kg: number) => Math.round(kg * 100) / 100

/** First multiple of the step beyond the load, in the given direction. */
function nextMultiple(load: number, step: number, direction: 1 | -1): number {
  const position = round(load / step)
  return round((direction === 1 ? Math.floor(position) + 1 : Math.ceil(position) - 1) * step)
}

/** Load available on the equipment closest to the given one, never zero. Halfway, the lighter one wins. */
export function nearestLoad(load: number, exercise?: Exercise, machine?: Machine): number {
  const wanted = round(load)
  const below = nextLoad(wanted, -1, exercise, machine)
  const above = nextLoad(below, 1, exercise, machine)
  return below > 0 && wanted - below <= above - wanted ? below : above
}

/** Dumbbells go up by 1 kg until 10 kg, by 2 kg beyond. */
const dumbbellStep = (load: number, direction: 1 | -1) => (load > 10 || (load === 10 && direction === 1) ? 2 : 1)

/**
 * Next or previous load the equipment really allows. An add-on weight does not shift the positions:
 * with a 2.5 step, 6.25 is followed by 7.5 and 5.
 */
export function nextLoad(load: number, direction: 1 | -1, exercise?: Exercise, machine?: Machine): number {
  if (machine || exercise?.tool !== 'dumbbells') return Math.max(0, nextMultiple(load, machine?.loadStep ?? DEFAULT_STEP, direction))
  const count = exercise.dumbbellLoad === 'both' ? 2 : 1
  const each = load / count
  return Math.max(0, round(nextMultiple(each, dumbbellStep(each, direction), direction) * count))
}
