import { muscleInfo } from '../data/muscles'
import type { ActivationLevel, Equipment, Exercise, LoadType, Machine, MuscleTarget, Tool } from '../data/types'
import { byActivation, headLevels, LEVELS } from '../rules/activation'
import { LOCALE } from './text'

export const LOAD_NAMES: Record<LoadType, string> = { stack: 'Weight stack', plates: 'Plates', none: 'None' }

export const KIND_NAMES: Record<Equipment, string> = {
  machine: 'Machines',
  freeWeights: 'Free weights',
  bodyweight: 'Bodyweight',
  cardio: 'Cardio',
}

export const TOOL_NAMES: Record<Tool, string> = { dumbbells: 'Dumbbells', barbell: 'Barbell', other: 'Other' }

export const machineName = (machine: Machine) => [machine.brand, machine.line].filter(Boolean).join(', ')

export const settingNames = ({ settings }: Exercise) => settings.map(({ name, value }) => `${name.toLowerCase()} ${value}`)

export const muscleNames = (muscles: MuscleTarget[]) => muscles.map((target) => muscleInfo(target.muscle).name).join(', ')

type Trained = Pick<Exercise, 'equipment' | 'muscles'>

export const isPlainCardio = ({ equipment, muscles }: Trained) => equipment === 'cardio' && muscles.length === 0

export const exerciseDetail = (exercise: Trained) => (isPlainCardio(exercise) ? KIND_NAMES.cardio : muscleNames(byActivation(exercise.muscles).slice(0, 3)))

/** What an exercise is done with: the machine, the equipment or the kind. */
export function placeName(exercise: Exercise, machine?: Machine): string {
  if (machine) return `${machine.model} ${machine.brand}`
  if (exercise.equipment === 'machine') return 'Machine to be chosen'
  if (exercise.tool && exercise.tool !== 'other') return TOOL_NAMES[exercise.tool]
  return KIND_NAMES[exercise.equipment]
}

export function exerciseSummary(exercise: Exercise, machine?: Machine): string {
  const parts = [placeName(exercise, machine)]
  if (exercise.tool === 'dumbbells') parts.push(exercise.dumbbellLoad === 'one' ? 'weight of one dumbbell' : 'both dumbbells together')
  if (exercise.oneSide) parts.push('one side at a time')
  return parts.join(', ')
}

export type MuscleLine = { key: string; name: string; level: ActivationLevel }

/** One line per muscle, or more if its parts work at different levels. */
export function muscleLines(target: MuscleTarget): MuscleLine[] {
  const { name, heads = {} } = muscleInfo(target.muscle)
  if (typeof target.level === 'string') return [{ key: target.muscle, name, level: target.level }]
  const levels = headLevels(target)
  return LEVELS.toReversed().flatMap((level) => {
    const names = Object.keys(heads)
      .filter((head) => levels[head] === level)
      .map((head) => heads[head]!.toLowerCase())
    if (names.length === 0) return []
    return { key: `${target.muscle}-${level}`, name: `${name}, ${new Intl.ListFormat(LOCALE).format(names)}`, level }
  })
}
