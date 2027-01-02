export type MuscleArea = 'Chest' | 'Back' | 'Shoulders' | 'Arms' | 'Legs' | 'Core'

type Muscle = {
  name: string
  area: MuscleArea
  /** Parts that can be specified, with their names. */
  heads?: Record<string, string>
}

export const MUSCLES = {
  chest: { name: 'Chest', area: 'Chest', heads: { upper: 'Upper', middle: 'Middle', lower: 'Lower' } },
  lats: { name: 'Lats', area: 'Back' },
  teresMajor: { name: 'Teres major', area: 'Back' },
  traps: { name: 'Traps', area: 'Back', heads: { upper: 'Upper', middle: 'Middle', lower: 'Lower' } },
  rhomboids: { name: 'Rhomboids', area: 'Back' },
  lowerBack: { name: 'Lower back', area: 'Back' },
  delts: { name: 'Delts', area: 'Shoulders', heads: { front: 'Front', side: 'Side', rear: 'Rear' } },
  rotatorCuff: { name: 'Rotator cuff', area: 'Shoulders' },
  biceps: { name: 'Biceps', area: 'Arms', heads: { long: 'Long head', short: 'Short head' } },
  brachialis: { name: 'Brachialis', area: 'Arms' },
  triceps: { name: 'Triceps', area: 'Arms', heads: { long: 'Long head', lateral: 'Lateral head', medial: 'Medial head' } },
  forearms: { name: 'Forearms', area: 'Arms', heads: { flexors: 'Flexors', extensors: 'Extensors' } },
  quads: {
    name: 'Quads',
    area: 'Legs',
    heads: {
      rectusFemoris: 'Rectus femoris',
      vastusLateralis: 'Vastus lateralis',
      vastusMedialis: 'Vastus medialis',
      vastusIntermedius: 'Vastus intermedius',
    },
  },
  hamstrings: {
    name: 'Hamstrings',
    area: 'Legs',
    heads: { bicepsFemoris: 'Biceps femoris', semitendinosus: 'Semitendinosus', semimembranosus: 'Semimembranosus' },
  },
  glutes: { name: 'Glutes', area: 'Legs', heads: { maximus: 'Maximus', medius: 'Medius', minimus: 'Minimus' } },
  adductors: { name: 'Adductors', area: 'Legs' },
  calves: { name: 'Calves', area: 'Legs', heads: { gastrocnemius: 'Gastrocnemius', soleus: 'Soleus' } },
  abs: { name: 'Abs', area: 'Core' },
  obliques: { name: 'Obliques', area: 'Core' },
} as const satisfies Record<string, Muscle>

export type MuscleId = keyof typeof MUSCLES

export const MUSCLE_IDS = Object.keys(MUSCLES) as MuscleId[]

export type HeadId<M extends MuscleId> = (typeof MUSCLES)[M] extends { heads: infer Heads } ? keyof Heads & string : never

export function muscleInfo(id: MuscleId): Muscle {
  return MUSCLES[id]
}

export function headIds(id: MuscleId): string[] {
  return Object.keys(muscleInfo(id).heads ?? {})
}
