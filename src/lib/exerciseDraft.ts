import type { Draft } from '../data/db'
import type { Equipment, Exercise } from '../data/types'
import { byActivation } from '../rules/activation'

export type ExerciseDraft = Draft<Exercise>

export function newExercise(equipment: Equipment): ExerciseDraft {
  return {
    name: '',
    equipment,
    machineId: null,
    tool: equipment === 'freeWeights' ? 'dumbbells' : null,
    dumbbellLoad: 'one',
    oneSide: false,
    timeOnly: false,
    settings: [],
    muscles: [],
    notes: '',
  }
}

export function toDraft(exercise: Exercise): ExerciseDraft {
  const { id, name, equipment, machineId, tool, dumbbellLoad, oneSide, timeOnly, settings, muscles, notes } = exercise
  return { id, name, equipment, machineId, tool, dumbbellLoad, oneSide, timeOnly, settings, muscles: byActivation(muscles), notes }
}
