import { type FormEvent, useState } from 'react'
import { Navigate, useLocation, useParams } from 'react-router'
import { Button } from '../components/Button'
import { Choice } from '../components/Choice'
import { ConfirmDialog, UnsavedDialog } from '../components/ConfirmDialog'
import { Field, NotesField, SelectField } from '../components/Field'
import { MuscleLevels, MusclesCard } from '../components/MuscleLevels'
import { RadioList } from '../components/RadioList'
import { EditingScreen, Screen } from '../components/Screen'
import { SettingsField } from '../components/SettingsField'
import { SidesField } from '../components/SidesField'
import { db, remove, saveExercise } from '../data/db'
import type { Equipment, Exercise, Machine, Tool } from '../data/types'
import { newExercise, toDraft } from '../lib/exerciseDraft'
import { KIND_NAMES, TOOL_NAMES } from '../lib/labels'
import { useGoBack, useUnsavedChanges } from '../lib/navigation'
import { usedInPlans } from '../lib/plans'
import { byName } from '../lib/text'
import { useList } from '../lib/useData'
import { MuscleRoutes } from './MuscleRoutes'

const KINDS: Partial<Record<string, Equipment>> = { pesi: 'freeWeights', 'corpo-libero': 'bodyweight', cardio: 'cardio' }

export function NewExercise() {
  const { kind = '' } = useParams()
  const equipment = KINDS[kind]
  if (!equipment) return <Navigate to="/esercizi" replace />
  return <ExerciseForm start={newExercise(equipment)} base={`/esercizi/nuovo/${kind}`} machines={[]} />
}

export function NewMachineExercise() {
  const { machineId } = useParams()
  const machines = useList(db.machines)
  if (!machines) return null
  const machine = machines.find(({ id }) => id === machineId)
  if (!machine) return <Navigate to="/esercizi" replace />
  return <ExerciseForm start={{ ...newExercise('machine'), machineId: machine.id }} base={`/esercizi/nuovo/macchinario/${machine.id}`} machines={machines} machine={machine} />
}

export function ExerciseEditor() {
  const { id } = useParams()
  const machines = useList(db.machines)
  const exercises = useList(db.exercises)
  const plans = useList(db.plans)
  if (!machines || !exercises || !plans) return null
  const exercise = exercises.find((candidate) => candidate.id === id)
  if (!exercise) return <Navigate to="/esercizi" replace />
  return <ExerciseForm exercise={exercise} start={toDraft(exercise)} base={`/esercizi/${exercise.id}/modifica`} machines={machines} usage={usedInPlans(plans, [exercise.id])} />
}

type FormProps = { exercise?: Exercise; start: ReturnType<typeof newExercise>; base: string; machines: Machine[]; machine?: Machine; usage?: string }

function ExerciseForm({ exercise, start, base, machines, machine, usage = '' }: FormProps) {
  const goBack = useGoBack('/esercizi')
  const { state } = useLocation()
  const [stepsToExit] = useState<number>(state?.stepsToExit ?? 1)
  const [initial] = useState(start)
  const [draft, setDraft] = useState(initial)
  const [deleting, setDeleting] = useState(false)
  const exit = useUnsavedChanges(JSON.stringify(draft) !== JSON.stringify(initial), base)
  const change = (part: Partial<typeof draft>) => setDraft((current) => ({ ...current, ...part }))

  async function submit(event: FormEvent) {
    event.preventDefault()
    const settings = draft.settings.map(({ name, value }) => ({ name: name.trim(), value: value.trim() })).filter(({ name, value }) => name && value)
    await saveExercise(db, { ...draft, name: draft.name.trim(), settings, notes: draft.notes.trim() })
    exit.allowExit()
    goBack(stepsToExit)
  }

  function cancel() {
    exit.allowExit()
    goBack()
  }

  async function confirmDelete() {
    if (!exercise) return
    exit.allowExit()
    // Salta anche la pagina dell'esercizio, che non esiste più.
    goBack(2)
    await remove(db.exercises, exercise.id)
  }

  const nameField = <Field label="Nome" required pattern=".*\S.*" value={draft.name} onChange={(event) => change({ name: event.target.value })} />
  const fields = (
    <form id="exercise-form" className="form" onSubmit={submit}>
      {!exercise && nameField}
      {draft.equipment === 'freeWeights' && (
        <section className="group">
          <h2>Con cosa lo fai</h2>
          <Choice<Tool>
            variant="chips"
            label="Con cosa lo fai"
            value={draft.tool ?? 'other'}
            onChange={(tool) => change({ tool })}
            options={(Object.entries(TOOL_NAMES) as [Tool, string][]).map(([value, label]) => ({ value, label }))}
          />
        </section>
      )}
      {draft.equipment !== 'cardio' &&
        (exercise ? (
          <MuscleLevels muscles={draft.muscles} onChange={(muscles) => change({ muscles })} base={`${base}/muscoli`} />
        ) : (
          <MusclesCard muscles={draft.muscles} to={`${base}/muscoli`} />
        ))}
      {draft.tool === 'dumbbells' && (
        <section>
          <h2>Il peso che segni è</h2>
          <RadioList<Exercise['dumbbellLoad']>
            label="Il peso che segni è"
            value={draft.dumbbellLoad}
            onChange={(dumbbellLoad) => change({ dumbbellLoad })}
            options={[
              { value: 'one', label: 'Quello di un manubrio' },
              { value: 'both', label: 'La somma dei due manubri' },
            ]}
          />
        </section>
      )}
      {draft.equipment !== 'cardio' && (
        <section className="group">
          <h2>Come si misura</h2>
          <Choice
            variant="chips"
            label="Come si misura"
            value={draft.timeOnly ? 'time' : 'any'}
            onChange={(measure) => change({ timeOnly: measure === 'time' })}
            options={[
              { value: 'any', label: 'Ripetizioni o tempo' },
              { value: 'time', label: 'Solo a tempo' },
            ]}
          />
          {draft.timeOnly && <p className="hint">Per le posizioni da tenere, come il plank. Non chiede le ripetizioni.</p>}
        </section>
      )}
      {draft.equipment === 'machine' && <SidesField value={draft.oneSide} onChange={(oneSide) => change({ oneSide })} />}
      {draft.equipment === 'machine' && exercise && (
        <SelectField label="Macchinario" value={draft.machineId ?? ''} onChange={(value) => change({ machineId: value || null })}>
          {!draft.machineId && <option value="">Da scegliere</option>}
          {machines.toSorted(byName(({ brand, model }) => `${brand} ${model}`)).map(({ id, brand, model }) => (
            <option key={id} value={id}>
              {brand} {model}
            </option>
          ))}
        </SelectField>
      )}
      {draft.equipment === 'machine' && <SettingsField value={draft.settings} onChange={(settings) => change({ settings })} />}
      {exercise && nameField}
      <NotesField value={draft.notes} onChange={(notes) => change({ notes })} />
      {exercise && (
        <button type="button" className="text-button" onClick={() => setDeleting(true)}>
          Elimina esercizio
        </button>
      )}
    </form>
  )
  const saveButton = (
    <Button type="submit" form="exercise-form">
      Salva
    </Button>
  )

  return (
    <>
      <MuscleRoutes name={draft.name.trim() || 'Nuovo esercizio'} muscles={draft.muscles} onChange={(muscles) => change({ muscles })} base={base}>
        {exercise ? (
          <EditingScreen name={exercise.name} onCancel={cancel} saveButton={saveButton}>
            {fields}
          </EditingScreen>
        ) : (
          <Screen title={machine ? 'Nuovo esercizio' : KIND_NAMES[draft.equipment]} subtitle={machine && `${machine.model} ${machine.brand}`} onBack={() => goBack()} footer={saveButton}>
            {fields}
          </Screen>
        )}
      </MuscleRoutes>
      {deleting && (
        <ConfirmDialog
          title="Eliminare l’esercizio?"
          text={`Non comparirà più tra gli esercizi da scegliere. ${usage}`}
          confirm="Elimina"
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(false)}
        />
      )}
      {exit.asking && <UnsavedDialog onLeave={exit.leave} onStay={exit.stay} />}
    </>
  )
}
