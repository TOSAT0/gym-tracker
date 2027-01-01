import { muscleInfo } from '../data/muscles'
import type { ActivationLevel, Equipment, Exercise, LoadType, Machine, MuscleTarget, Tool } from '../data/types'
import { byActivation, headLevels, LEVELS } from '../rules/activation'

export const LOAD_NAMES: Record<LoadType, string> = { stack: 'Pacco pesi', plates: 'Dischi', none: 'Nessuno' }

export const KIND_NAMES: Record<Equipment, string> = {
  machine: 'Macchinari',
  freeWeights: 'Pesi',
  bodyweight: 'Corpo libero',
  cardio: 'Cardio',
}

export const TOOL_NAMES: Record<Tool, string> = { dumbbells: 'Manubri', barbell: 'Bilanciere', other: 'Altro' }

export const machineName = (machine: Machine) => [machine.brand, machine.line].filter(Boolean).join(', ')

export const settingNames = ({ settings }: Exercise) => settings.map(({ name, value }) => `${name.toLowerCase()} ${value}`)

export const muscleNames = (muscles: MuscleTarget[]) => muscles.map((target) => muscleInfo(target.muscle).name).join(', ')

type Trained = Pick<Exercise, 'equipment' | 'muscles'>

export const isPlainCardio = ({ equipment, muscles }: Trained) => equipment === 'cardio' && muscles.length === 0

export const exerciseDetail = (exercise: Trained) => (isPlainCardio(exercise) ? KIND_NAMES.cardio : muscleNames(byActivation(exercise.muscles).slice(0, 3)))

/** Con cosa si fa un esercizio: la macchina, l'attrezzo o il tipo. */
export function placeName(exercise: Exercise, machine?: Machine): string {
  if (machine) return `${machine.model} ${machine.brand}`
  if (exercise.equipment === 'machine') return 'Macchina da scegliere'
  if (exercise.tool && exercise.tool !== 'other') return TOOL_NAMES[exercise.tool]
  return KIND_NAMES[exercise.equipment]
}

export function exerciseSummary(exercise: Exercise, machine?: Machine): string {
  const parts = [placeName(exercise, machine)]
  if (exercise.tool === 'dumbbells') parts.push(exercise.dumbbellLoad === 'one' ? 'peso di un manubrio' : 'somma dei due manubri')
  if (exercise.oneSide) parts.push('un lato alla volta')
  return parts.join(', ')
}

export type MuscleLine = { key: string; name: string; level: ActivationLevel }

/** Una riga per muscolo, o più di una se i fasci lavorano a livelli diversi. */
export function muscleLines(target: MuscleTarget): MuscleLine[] {
  const { name, heads = {} } = muscleInfo(target.muscle)
  if (typeof target.level === 'string') return [{ key: target.muscle, name, level: target.level }]
  const levels = headLevels(target)
  return LEVELS.toReversed().flatMap((level) => {
    const names = Object.keys(heads)
      .filter((head) => levels[head] === level)
      .map((head) => heads[head]!.toLowerCase())
    if (names.length === 0) return []
    return { key: `${target.muscle}-${level}`, name: `${name}, ${new Intl.ListFormat('it').format(names)}`, level }
  })
}
