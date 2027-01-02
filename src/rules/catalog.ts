import type { Equipment, Exercise, Machine } from '../data/types'
import { muscleNames, TOOL_NAMES } from '../lib/labels'
import { byName, matches } from '../lib/text'

export type MachineItem = { machine: Machine; exercises: Exercise[] }

export type Catalog = {
  machines: MachineItem[]
  /** Exercises without a machine, split by kind. */
  others: { kind: Equipment; exercises: Exercise[] }[]
}

const OTHER_KINDS: Equipment[] = ['freeWeights', 'bodyweight', 'cardio']

/** Machines in alphabetical order with their exercises, then the exercises without a machine. */
export function buildCatalog(machines: Machine[], exercises: Exercise[], query: string): Catalog {
  const sorted = exercises.toSorted(byName(({ name }) => name))
  const found = (exercise: Exercise, extra = '') =>
    matches(query, exercise.name, extra, exercise.tool ? TOOL_NAMES[exercise.tool] : '', muscleNames(exercise.muscles))

  return {
    machines: machines.toSorted(byName(({ model, brand }) => `${model} ${brand}`)).flatMap((machine) => {
      const name = `${machine.brand} ${machine.model} ${machine.line}`
      const own = sorted.filter(({ machineId }) => machineId === machine.id)
      const shown = matches(query, name) ? own : own.filter((exercise) => found(exercise, name))
      return shown.length > 0 || matches(query, name) ? { machine, exercises: shown } : []
    }),
    others: OTHER_KINDS.map((kind) => ({ kind, exercises: sorted.filter((exercise) => !exercise.machineId && exercise.equipment === kind && found(exercise)) })).filter(
      (group) => group.exercises.length > 0,
    ),
  }
}
