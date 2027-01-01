export type MuscleArea = 'Petto' | 'Schiena' | 'Spalle' | 'Braccia' | 'Gambe' | 'Core'

type Muscle = {
  name: string
  area: MuscleArea
  /** Fasci che si possono indicare, con il loro nome. */
  heads?: Record<string, string>
}

export const MUSCLES = {
  chest: { name: 'Pettorale', area: 'Petto', heads: { upper: 'Fascio alto', middle: 'Fascio medio', lower: 'Fascio basso' } },
  lats: { name: 'Dorsale', area: 'Schiena' },
  teresMajor: { name: 'Grande rotondo', area: 'Schiena' },
  traps: { name: 'Trapezio', area: 'Schiena', heads: { upper: 'Fascio alto', middle: 'Fascio medio', lower: 'Fascio basso' } },
  rhomboids: { name: 'Romboidi', area: 'Schiena' },
  lowerBack: { name: 'Lombari', area: 'Schiena' },
  delts: { name: 'Deltoide', area: 'Spalle', heads: { front: 'Anteriore', side: 'Laterale', rear: 'Posteriore' } },
  rotatorCuff: { name: 'Cuffia dei rotatori', area: 'Spalle' },
  biceps: { name: 'Bicipite', area: 'Braccia', heads: { long: 'Capo lungo', short: 'Capo breve' } },
  brachialis: { name: 'Brachiale', area: 'Braccia' },
  triceps: { name: 'Tricipite', area: 'Braccia', heads: { long: 'Capo lungo', lateral: 'Capo laterale', medial: 'Capo mediale' } },
  forearms: { name: 'Avambracci', area: 'Braccia', heads: { flexors: 'Flessori', extensors: 'Estensori' } },
  quads: {
    name: 'Quadricipite',
    area: 'Gambe',
    heads: {
      rectusFemoris: 'Retto femorale',
      vastusLateralis: 'Vasto laterale',
      vastusMedialis: 'Vasto mediale',
      vastusIntermedius: 'Vasto intermedio',
    },
  },
  hamstrings: {
    name: 'Femorali',
    area: 'Gambe',
    heads: { bicepsFemoris: 'Bicipite femorale', semitendinosus: 'Semitendinoso', semimembranosus: 'Semimembranoso' },
  },
  glutes: { name: 'Glutei', area: 'Gambe', heads: { maximus: 'Grande', medius: 'Medio', minimus: 'Piccolo' } },
  adductors: { name: 'Adduttori', area: 'Gambe' },
  calves: { name: 'Polpacci', area: 'Gambe', heads: { gastrocnemius: 'Gastrocnemio', soleus: 'Soleo' } },
  abs: { name: 'Addominali', area: 'Core' },
  obliques: { name: 'Obliqui', area: 'Core' },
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
