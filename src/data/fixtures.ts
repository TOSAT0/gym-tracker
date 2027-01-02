import type { Exercise, Machine, MuscleTarget } from './types'

const stored = { createdAt: 0, updatedAt: 0, deletedAt: null }

const machine = (id: string, model: string, loadType: Machine['loadType'], loadStep: number): Machine => ({
  ...stored, id, brand: 'Acme', model, line: '', loadType, loadStep, notes: '',
})

const exercise = (id: string, name: string, machineId: string | null, muscles: MuscleTarget[], over: Partial<Exercise> = {}): Exercise => ({
  ...stored, id, name, equipment: machineId ? 'machine' : 'bodyweight', machineId, tool: null, dumbbellLoad: 'one', oneSide: false, timeOnly: false, bodyShare: 0, settings: [], muscles, notes: '', ...over,
})

export const machines: Machine[] = [
  machine('press', 'Chest press', 'stack', 2.5),
  machine('fly', 'Pec fly', 'stack', 5),
  machine('cables', 'Cable station', 'stack', 2.5),
  machine('rack', 'Power rack', 'plates', 2.5),
  machine('sled', 'Leg press', 'plates', 5),
]

const chest: MuscleTarget[] = [
  { muscle: 'chest', level: 'high' },
  { muscle: 'delts', level: { front: 'medium' } },
]
const pressing: MuscleTarget[] = [...chest, { muscle: 'triceps', level: 'medium' }]

export const exercises: Exercise[] = [
  exercise('chest-press', 'Chest press', 'press', pressing),
  exercise('machine-fly', 'Machine fly', 'fly', chest),
  exercise('cable-fly', 'Cable fly', 'cables', chest),
  exercise('bar-pushdown', 'Bar pushdown', 'cables', [{ muscle: 'triceps', level: 'high' }]),
  exercise('rope-pushdown', 'Rope pushdown', 'cables', [{ muscle: 'triceps', level: 'high' }]),
  exercise('cable-crunch', 'Cable crunch', 'cables', [{ muscle: 'abs', level: 'high' }]),
  exercise('bench-press', 'Bench press', 'rack', pressing),
  exercise('leg-press', 'Leg press', 'sled', [{ muscle: 'quads', level: 'high' }, { muscle: 'glutes', level: 'medium' }]),
  exercise('dumbbell-curl', 'Dumbbell curl', null, [{ muscle: 'biceps', level: 'high' }], { equipment: 'freeWeights', tool: 'dumbbells' }),
  exercise('pull-ups', 'Pull-ups', null, [{ muscle: 'lats', level: 'high' }], { bodyShare: 1 }),
  exercise('push-ups', 'Push-ups', null, pressing, { bodyShare: 0.72 }),
  exercise('plank', 'Plank', null, [{ muscle: 'abs', level: 'high' }], { timeOnly: true }),
]
