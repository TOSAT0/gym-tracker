import type { Equipment, Exercise, Machine, MuscleTarget, Stored, Tool } from './types'

type Preset = { id: string; name: string; equipment?: Equipment; tool?: Tool; oneSide?: boolean; timeOnly?: boolean; muscles: MuscleTarget[]; notes?: string }

type PresetMachine = { code: string; brand: string; line: string; model: string; exercises: Preset[] }

const elbowFlexors = (level: 'medium' | 'high'): MuscleTarget[] => [
  { muscle: 'biceps', level },
  { muscle: 'brachialis', level },
]

const retractors = (level: 'medium' | 'high'): MuscleTarget[] => [
  { muscle: 'traps', level: { middle: level, lower: level } },
  { muscle: 'rhomboids', level },
]

const lats = (level: 'medium' | 'high'): MuscleTarget[] => [
  { muscle: 'lats', level },
  { muscle: 'teresMajor', level },
]

const flatPress: MuscleTarget[] = [
  { muscle: 'chest', level: 'high' },
  { muscle: 'triceps', level: 'medium' },
  { muscle: 'delts', level: { front: 'medium' } },
]

const inclinePress: MuscleTarget[] = [
  { muscle: 'chest', level: { upper: 'high', middle: 'medium', lower: 'medium' } },
  { muscle: 'triceps', level: 'medium' },
  { muscle: 'delts', level: { front: 'medium' } },
]

const MACHINES: PresetMachine[] = [
  {
    code: 'MG05',
    brand: 'Technogym',
    line: 'Pure Strength',
    model: 'Chest Press',
    exercises: [
      { id: 'mg05-spinte-orizzontali', name: 'Spinte orizzontali', muscles: flatPress },
    ],
  },
  {
    code: 'MG10',
    brand: 'Technogym',
    line: 'Pure Strength',
    model: 'Wide Chest Press',
    exercises: [
      { id: 'mg10-spinte-declinate', name: 'Spinte declinate', muscles: [{ muscle: 'chest', level: { upper: 'low', middle: 'high', lower: 'high' } }, { muscle: 'triceps', level: 'medium' }, { muscle: 'delts', level: { front: 'low' } }] },
    ],
  },
  {
    code: 'MG15',
    brand: 'Technogym',
    line: 'Pure Strength',
    model: 'Incline Chest Press',
    exercises: [
      { id: 'mg15-spinte-inclinate', name: 'Spinte inclinate', muscles: inclinePress },
    ],
  },
  {
    code: 'MG35',
    brand: 'Technogym',
    line: 'Pure Strength',
    model: 'Shoulder Press',
    exercises: [
      { id: 'mg35-spinte-sopra-la-testa', name: 'Spinte sopra la testa', muscles: [{ muscle: 'delts', level: { front: 'high', side: 'medium' } }, { muscle: 'triceps', level: 'medium' }] },
    ],
  },
  {
    code: '1FW043',
    brand: 'Panatta',
    line: 'Freeweight Special',
    model: 'Super Middle Chest Flight',
    exercises: [
      { id: '1fw043-croci', name: 'Croci', muscles: [{ muscle: 'chest', level: 'high' }] },
    ],
  },
  {
    code: 'MB82',
    brand: 'Technogym',
    line: '',
    model: 'Multipower',
    exercises: [
      { id: 'mb82-panca-inclinata', name: 'Panca inclinata', muscles: inclinePress },
      { id: 'mb82-calf-in-piedi', name: 'Calf in piedi', muscles: [{ muscle: 'calves', level: { gastrocnemius: 'high', soleus: 'medium' } }], notes: 'A ginocchio esteso, con pausa di 1-2 secondi in basso.' },
    ],
  },
  {
    code: 'MQ0F',
    brand: 'Technogym',
    line: '',
    model: 'Cable Tower',
    exercises: [
      { id: 'mq0f-alzate-laterali', name: 'Alzate laterali', muscles: [{ muscle: 'delts', level: { side: 'high' } }] },
      { id: 'mq0f-estensioni-sopra-la-testa', name: 'Estensioni sopra la testa', muscles: [{ muscle: 'triceps', level: { long: 'high', lateral: 'medium', medial: 'medium' } }] },
      { id: 'mq0f-push-down-con-la-corda', name: 'Push down con la corda', muscles: [{ muscle: 'triceps', level: 'high' }] },
      { id: 'mq0f-push-down-con-la-barra', name: 'Push down con la barra', muscles: [{ muscle: 'triceps', level: 'high' }] },
      { id: 'mq0f-bayesian-curl', name: 'Bayesian curl', muscles: elbowFlexors('high') },
      { id: 'mq0f-curl-barra', name: 'Curl con la barra', muscles: elbowFlexors('high'), notes: 'Cavo in basso, palmi in alto.' },
      { id: 'mq0f-curl-inverso-barra', name: 'Curl inverso con la barra', muscles: [{ muscle: 'brachialis', level: 'high' }, { muscle: 'biceps', level: 'medium' }, { muscle: 'forearms', level: { extensors: 'medium' } }], notes: 'Cavo in basso, palmi in basso.' },
      { id: 'mq0f-flessioni-polso', name: 'Flessioni del polso, cavo alto', muscles: [{ muscle: 'forearms', level: { flexors: 'high' } }], notes: 'Barra in alto: portala un po’ giù, poi chiudi i polsi verso il basso.' },
      { id: 'mq0f-estensioni-polso', name: 'Estensioni del polso, cavo basso', muscles: [{ muscle: 'forearms', level: { extensors: 'high' } }], notes: 'Palmi in basso, braccia ferme, solleva solo i polsi.' },
      { id: 'mq0f-crunch', name: 'Crunch al cavo', muscles: [{ muscle: 'abs', level: 'high' }] },
      { id: 'mq0f-face-pull', name: 'Face pull', muscles: [{ muscle: 'delts', level: { rear: 'high' } }, ...retractors('medium'), { muscle: 'rotatorCuff', level: 'medium' }] },
    ],
  },
  {
    code: 'MG20',
    brand: 'Technogym',
    line: 'Pure Strength',
    model: 'Pulldown',
    exercises: [
      { id: 'mg20-tirate-verticali', name: 'Tirate verticali', muscles: [...lats('high'), ...elbowFlexors('medium'), ...retractors('medium')] },
    ],
  },
  {
    code: 'PG12',
    brand: 'Technogym',
    line: 'Pure',
    model: 'T Bar Row',
    exercises: [
      { id: 'pg12-rematore-a-gomiti-larghi', name: 'Rematore a gomiti larghi', muscles: [...retractors('high'), ...elbowFlexors('medium'), { muscle: 'delts', level: { rear: 'medium' } }, ...lats('medium')], notes: 'Chiudi le scapole in alto e lasciale allargare in basso.' },
      { id: 'pg12-rematore-a-gomiti-stretti', name: 'Rematore a gomiti stretti', muscles: [...lats('high'), ...elbowFlexors('medium'), ...retractors('medium'), { muscle: 'delts', level: { rear: 'medium' } }] },
    ],
  },
  {
    code: '1FW003',
    brand: 'Panatta',
    line: 'Freeweight Special',
    model: 'Super High Row',
    exercises: [
      { id: '1fw003-tirate-dallalto-presa-neutra', name: 'Tirate dall’alto, presa neutra', oneSide: true, muscles: [...lats('high'), ...elbowFlexors('medium'), ...retractors('medium')], notes: 'Palmi uno verso l’altro.' },
      { id: '1fw003-tirate-dallalto-presa-prona', name: 'Tirate dall’alto, presa prona', oneSide: true, muscles: [...lats('high'), { muscle: 'biceps', level: 'low' }, { muscle: 'brachialis', level: 'medium' }, ...retractors('medium')], notes: 'Palmi girati un po’ in avanti.' },
      { id: '1fw003-tirate-dallalto-presa-supina', name: 'Tirate dall’alto, presa supina', oneSide: true, muscles: [...lats('high'), ...elbowFlexors('medium'), ...retractors('medium')], notes: 'Palmi girati un po’ verso di te.' },
    ],
  },
  {
    code: 'MNWP',
    brand: 'Technogym',
    line: 'Selection 900',
    model: 'Pulley',
    exercises: [
      { id: 'mnwp-rematore-seduto-con-triangolo', name: 'Rematore seduto con triangolo', muscles: [...lats('high'), ...elbowFlexors('medium'), ...retractors('medium'), { muscle: 'delts', level: { rear: 'medium' } }], notes: 'Tira verso l’addome, gomiti vicini ai fianchi.' },
    ],
  },
  {
    code: 'MG25',
    brand: 'Technogym',
    line: 'Pure Strength',
    model: 'Low Row',
    exercises: [
      { id: 'mg25-rematore-basso-presa-neutra', name: 'Rematore basso, presa neutra', muscles: [...lats('high'), ...elbowFlexors('medium'), ...retractors('medium'), { muscle: 'delts', level: { rear: 'medium' } }] },
      { id: 'mg25-rematore-basso-presa-prona', name: 'Rematore basso, presa prona', muscles: [...retractors('high'), ...lats('medium'), { muscle: 'biceps', level: 'low' }, { muscle: 'brachialis', level: 'medium' }, { muscle: 'delts', level: { rear: 'medium' } }] },
    ],
  },
  {
    code: 'MG30',
    brand: 'Technogym',
    line: 'Pure Strength',
    model: 'Row',
    exercises: [
      { id: 'mg30-rematore-orizzontale-presa-neutra', name: 'Rematore orizzontale, presa neutra', muscles: [...retractors('high'), ...lats('medium'), ...elbowFlexors('medium'), { muscle: 'delts', level: { rear: 'medium' } }] },
      { id: 'mg30-rematore-orizzontale-presa-prona', name: 'Rematore orizzontale, presa prona', muscles: [...retractors('high'), ...lats('medium'), { muscle: 'biceps', level: 'low' }, { muscle: 'brachialis', level: 'medium' }, { muscle: 'delts', level: { rear: 'medium' } }] },
    ],
  },
  {
    code: 'MNNC',
    brand: 'Technogym',
    line: 'Selection 700',
    model: 'Dual Pectoral / Reverse Fly',
    exercises: [
      { id: 'mnnc-croci-inverse', name: 'Croci inverse', muscles: [{ muscle: 'delts', level: { rear: 'high' } }, ...retractors('medium')] },
      { id: 'mnnc-croci', name: 'Croci', muscles: [{ muscle: 'chest', level: 'high' }] },
    ],
  },
  {
    code: 'PA06',
    brand: 'Technogym',
    line: 'Element',
    model: 'Scott Bench',
    exercises: [
      { id: 'pa06-curl-con-manubri', name: 'Curl con manubri', muscles: elbowFlexors('high') },
      { id: 'pa06-curl-con-bilanciere', name: 'Curl con bilanciere', muscles: elbowFlexors('high') },
    ],
  },
  {
    code: 'PA05',
    brand: 'Technogym',
    line: 'Element',
    model: 'Lower Back Bench',
    exercises: [
      { id: 'pa05-iperestensioni', name: 'Iperestensioni', muscles: [{ muscle: 'lowerBack', level: 'high' }, { muscle: 'glutes', level: { maximus: 'medium' } }, { muscle: 'hamstrings', level: 'medium' }], notes: 'Cuscino all’altezza del bacino: arrotonda la schiena in basso e raddrizzala piano.' },
    ],
  },
  {
    code: 'MG85',
    brand: 'Technogym',
    line: 'Pure Strength',
    model: 'Hack Squat',
    exercises: [
      { id: 'mg85-squat-piedi-al-centro', name: 'Squat, piedi al centro', muscles: [{ muscle: 'quads', level: { rectusFemoris: 'low', vastusLateralis: 'high', vastusMedialis: 'high', vastusIntermedius: 'high' } }, { muscle: 'glutes', level: { maximus: 'medium' } }, { muscle: 'adductors', level: 'medium' }], notes: 'Scendi in profondità.' },
      { id: 'mg85-squat-piedi-alti', name: 'Squat, piedi alti', muscles: [{ muscle: 'glutes', level: { maximus: 'high' } }, { muscle: 'quads', level: { rectusFemoris: 'low', vastusLateralis: 'medium', vastusMedialis: 'medium', vastusIntermedius: 'medium' } }, { muscle: 'adductors', level: 'medium' }, { muscle: 'hamstrings', level: 'low' }], notes: 'Scendi in profondità.' },
      { id: 'mg85-squat-piedi-bassi', name: 'Squat, piedi bassi', muscles: [{ muscle: 'quads', level: { rectusFemoris: 'low', vastusLateralis: 'high', vastusMedialis: 'high', vastusIntermedius: 'high' } }, { muscle: 'glutes', level: { maximus: 'low' } }, { muscle: 'adductors', level: 'low' }], notes: 'Scendi in profondità.' },
    ],
  },
  {
    code: 'MG75',
    brand: 'Technogym',
    line: 'Pure Strength',
    model: 'Linear Leg Press',
    exercises: [
      { id: 'mg75-spinta-piedi-al-centro', name: 'Spinta, piedi al centro', muscles: [{ muscle: 'quads', level: { rectusFemoris: 'low', vastusLateralis: 'high', vastusMedialis: 'high', vastusIntermedius: 'high' } }, { muscle: 'glutes', level: { maximus: 'medium' } }] },
      { id: 'mg75-spinta-piedi-alti', name: 'Spinta, piedi alti', muscles: [{ muscle: 'glutes', level: { maximus: 'high' } }, { muscle: 'quads', level: { rectusFemoris: 'low', vastusLateralis: 'medium', vastusMedialis: 'medium', vastusIntermedius: 'medium' } }, { muscle: 'hamstrings', level: 'low' }] },
      { id: 'mg75-spinta-piedi-bassi', name: 'Spinta, piedi bassi', muscles: [{ muscle: 'quads', level: { rectusFemoris: 'low', vastusLateralis: 'high', vastusMedialis: 'high', vastusIntermedius: 'high' } }, { muscle: 'glutes', level: { maximus: 'low' } }] },
    ],
  },
  {
    code: 'MG87',
    brand: 'Technogym',
    line: 'Pure Strength',
    model: 'Deadlift',
    exercises: [
      { id: 'mg87-stacchi-a-gambe-tese', name: 'Stacchi a gambe tese', muscles: [{ muscle: 'hamstrings', level: 'high' }, { muscle: 'glutes', level: { maximus: 'medium' } }, { muscle: 'lowerBack', level: 'medium' }] },
      { id: 'mg87-stacchi-classici', name: 'Stacchi classici', muscles: [{ muscle: 'glutes', level: { maximus: 'high' } }, { muscle: 'lowerBack', level: 'high' }, { muscle: 'hamstrings', level: 'medium' }, { muscle: 'quads', level: { rectusFemoris: 'low', vastusLateralis: 'medium', vastusMedialis: 'medium', vastusIntermedius: 'medium' } }, { muscle: 'forearms', level: { flexors: 'low' } }] },
      { id: 'mg87-squat-bulgaro', name: 'Squat bulgaro', oneSide: true, muscles: [{ muscle: 'quads', level: { rectusFemoris: 'low', vastusLateralis: 'high', vastusMedialis: 'high', vastusIntermedius: 'high' } }, { muscle: 'glutes', level: { maximus: 'high' } }, { muscle: 'adductors', level: 'medium' }, { muscle: 'hamstrings', level: 'low' }] },
    ],
  },
  {
    code: 'MNMC',
    brand: 'Technogym',
    line: 'Selection 700',
    model: 'Dual Leg Curl / Extension',
    exercises: [
      { id: 'mnmc-flessioni-delle-gambe', name: 'Flessioni delle gambe', muscles: [{ muscle: 'hamstrings', level: 'high' }] },
      { id: 'mnmc-estensioni-delle-gambe', name: 'Estensioni delle gambe', muscles: [{ muscle: 'quads', level: 'high' }] },
    ],
  },
  {
    code: 'MNIC',
    brand: 'Technogym',
    line: 'Selection 700',
    model: 'Leg Curl',
    exercises: [
      { id: 'mnic-flessioni-delle-gambe', name: 'Flessioni delle gambe', muscles: [{ muscle: 'hamstrings', level: 'high' }] },
    ],
  },
  {
    code: 'MNJC',
    brand: 'Technogym',
    line: 'Selection 700',
    model: 'Leg Extension',
    exercises: [
      { id: 'mnjc-estensioni-delle-gambe', name: 'Estensioni delle gambe', muscles: [{ muscle: 'quads', level: 'high' }] },
    ],
  },
  {
    code: 'MNQP',
    brand: 'Technogym',
    line: 'Selection 900',
    model: 'Adductor',
    exercises: [
      { id: 'mnqp-adduzioni', name: 'Adduzioni', muscles: [{ muscle: 'adductors', level: 'high' }] },
    ],
  },
  {
    code: 'MNPP',
    brand: 'Technogym',
    line: 'Selection 900',
    model: 'Abductor',
    exercises: [
      { id: 'mnpp-abduzioni', name: 'Abduzioni', muscles: [{ muscle: 'glutes', level: { medius: 'high', minimus: 'high' } }] },
    ],
  },
  {
    code: 'DFKR',
    brand: 'Technogym',
    line: 'Excite',
    model: 'Run Rev',
    exercises: [
      { id: 'dfkr-corsa', name: 'Corsa', equipment: 'cardio', muscles: [] },
      { id: 'dfkr-camminata', name: 'Camminata', equipment: 'cardio', muscles: [] },
      { id: 'dfkr-camminata-in-salita', name: 'Camminata in salita', equipment: 'cardio', muscles: [] },
    ],
  },
]

const OTHERS: Preset[] = [
  { id: 'hammer-curl', name: 'Hammer curl', equipment: 'freeWeights', tool: 'dumbbells', muscles: [...elbowFlexors('high'), { muscle: 'forearms', level: 'medium' }] },
  { id: 'manubri-estensioni-polso', name: 'Estensioni del polso', equipment: 'freeWeights', tool: 'dumbbells', oneSide: true, muscles: [{ muscle: 'forearms', level: { extensors: 'high' } }], notes: 'Avambraccio appoggiato sul ginocchio, palmo in basso, solleva la mano.' },
  { id: 'manubri-flessioni-polso', name: 'Flessioni del polso', equipment: 'freeWeights', tool: 'dumbbells', oneSide: true, muscles: [{ muscle: 'forearms', level: { flexors: 'high' } }], notes: 'Avambraccio appoggiato sul ginocchio, palmo in alto, solleva la mano.' },
  { id: 'trazioni-larghe', name: 'Trazioni larghe, presa prona', equipment: 'bodyweight', muscles: [...lats('high'), ...elbowFlexors('medium'), ...retractors('medium')], notes: 'Mani rivolte in avanti.' },
  { id: 'trazioni-strette', name: 'Trazioni strette, presa supina', equipment: 'bodyweight', muscles: [...lats('high'), { muscle: 'biceps', level: 'high' }, { muscle: 'brachialis', level: 'medium' }, ...retractors('medium')], notes: 'Mani rivolte verso di te.' },
  { id: 'piegamenti', name: 'Piegamenti', equipment: 'bodyweight', muscles: [...flatPress, { muscle: 'abs', level: 'low' }] },
  { id: 'plank', name: 'Plank', equipment: 'bodyweight', timeOnly: true, muscles: [{ muscle: 'abs', level: 'high' }, { muscle: 'obliques', level: 'medium' }] },
]

/** Date fisse, come gli id: se due dispositivi partono con gli stessi dati, le modifiche fatte in seguito prevalgono. */
const UNTOUCHED: Omit<Stored, 'id'> = { createdAt: 0, updatedAt: 0, deletedAt: null }

const machineId = ({ brand, code }: PresetMachine) => `${brand}-${code}`.toLowerCase()

/** Le altre macchine si caricano con i dischi, salendo di 2,5 kg. Le Panatta hanno un carico per braccio, T Bar Row e Lower Back Bench un solo punto di carico. */
const LOADS: Record<string, Pick<Machine, 'loadType' | 'loadStep'>> = {
  MQ0F: { loadType: 'stack', loadStep: 2.5 },
  MNWP: { loadType: 'stack', loadStep: 2.5 },
  MNNC: { loadType: 'stack', loadStep: 2.5 },
  MNIC: { loadType: 'stack', loadStep: 2.5 },
  MNQP: { loadType: 'stack', loadStep: 2.5 },
  MNPP: { loadType: 'stack', loadStep: 2.5 },
  MNMC: { loadType: 'stack', loadStep: 2.5 },
  MNJC: { loadType: 'stack', loadStep: 2.5 },
  '1FW043': { loadType: 'plates', loadStep: 1.25 },
  '1FW003': { loadType: 'plates', loadStep: 1.25 },
  PG12: { loadType: 'plates', loadStep: 1.25 },
  PA05: { loadType: 'plates', loadStep: 1.25 },
  DFKR: { loadType: 'none', loadStep: 2.5 },
}

export function presetMachines(): Machine[] {
  return MACHINES.map((preset) => {
    const { brand, line, model, code } = preset
    return { id: machineId(preset), brand, line, model, ...(LOADS[code] ?? { loadType: 'plates', loadStep: 2.5 }), notes: `Codice ${code}.`, ...UNTOUCHED }
  })
}

const toExercise = (preset: Preset, machine: string | null): Exercise => ({
  equipment: 'machine',
  tool: null,
  dumbbellLoad: 'one',
  oneSide: false,
  timeOnly: false,
  settings: [],
  notes: '',
  ...preset,
  machineId: machine,
  ...UNTOUCHED,
})

export function presetExercises(): Exercise[] {
  return [
    ...MACHINES.flatMap((machine) => machine.exercises.map((preset) => toExercise(preset, machineId(machine)))),
    ...OTHERS.map((preset) => toExercise(preset, null)),
  ]
}
