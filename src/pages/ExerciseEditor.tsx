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
import { PUSH_UP_SHARE } from '../rules/body'
import { MuscleRoutes } from './MuscleRoutes'

const KINDS: Partial<Record<string, Equipment>> = { weights: 'freeWeights', bodyweight: 'bodyweight', cardio: 'cardio' }

export function NewExercise() {
  const { kind = '' } = useParams()
  const equipment = KINDS[kind]
  if (!equipment) return <Navigate to="/exercises" replace />
  return <ExerciseForm start={newExercise(equipment)} base={`/exercises/new/${kind}`} machines={[]} />
}

export function NewMachineExercise() {
  const { machineId } = useParams()
  const machines = useList(db.machines)
  if (!machines) return null
  const machine = machines.find(({ id }) => id === machineId)
  if (!machine) return <Navigate to="/exercises" replace />
  return <ExerciseForm start={{ ...newExercise('machine'), machineId: machine.id }} base={`/exercises/new/machine/${machine.id}`} machines={machines} machine={machine} />
}

export function ExerciseEditor() {
  const { id } = useParams()
  const machines = useList(db.machines)
  const exercises = useList(db.exercises)
  const plans = useList(db.plans)
  if (!machines || !exercises || !plans) return null
  const exercise = exercises.find((candidate) => candidate.id === id)
  if (!exercise) return <Navigate to="/exercises" replace />
  return <ExerciseForm exercise={exercise} start={toDraft(exercise)} base={`/exercises/${exercise.id}/edit`} machines={machines} usage={usedInPlans(plans, [exercise.id])} />
}

type FormProps = { exercise?: Exercise; start: ReturnType<typeof newExercise>; base: string; machines: Machine[]; machine?: Machine; usage?: string }

function ExerciseForm({ exercise, start, base, machines, machine, usage = '' }: FormProps) {
  const goBack = useGoBack('/exercises')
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
    // Also skips the exercise page, which no longer exists.
    goBack(2)
    await remove(db.exercises, exercise.id)
  }

  const nameField = <Field label="Name" required pattern=".*\S.*" value={draft.name} onChange={(event) => change({ name: event.target.value })} />
  const fields = (
    <form id="exercise-form" className="form" onSubmit={submit}>
      {!exercise && nameField}
      {draft.equipment === 'freeWeights' && (
        <section className="group">
          <h2>What you do it with</h2>
          <Choice<Tool>
            variant="chips"
            label="What you do it with"
            value={draft.tool ?? 'other'}
            onChange={(tool) => change({ tool })}
            options={(Object.entries(TOOL_NAMES) as [Tool, string][]).map(([value, label]) => ({ value, label }))}
          />
        </section>
      )}
      {draft.equipment !== 'cardio' &&
        (exercise ? (
          <MuscleLevels muscles={draft.muscles} onChange={(muscles) => change({ muscles })} base={`${base}/muscles`} />
        ) : (
          <MusclesCard muscles={draft.muscles} to={`${base}/muscles`} />
        ))}
      {draft.tool === 'dumbbells' && (
        <section>
          <h2>The weight you log is</h2>
          <RadioList<Exercise['dumbbellLoad']>
            label="The weight you log is"
            value={draft.dumbbellLoad}
            onChange={(dumbbellLoad) => change({ dumbbellLoad })}
            options={[
              { value: 'one', label: 'That of one dumbbell' },
              { value: 'both', label: 'Both dumbbells together' },
            ]}
          />
        </section>
      )}
      {draft.equipment !== 'cardio' && (
        <section className="group">
          <h2>How it is measured</h2>
          <Choice
            variant="chips"
            label="How it is measured"
            value={draft.timeOnly ? 'time' : 'any'}
            onChange={(measure) => change({ timeOnly: measure === 'time' })}
            options={[
              { value: 'any', label: 'Reps or time' },
              { value: 'time', label: 'Time only' },
            ]}
          />
          {draft.timeOnly && <p className="hint">For positions you hold, like a plank. It does not ask for reps.</p>}
        </section>
      )}
      {draft.equipment === 'bodyweight' && !draft.timeOnly && (
        <section>
          <h2>Body weight lifted</h2>
          <RadioList
            label="Body weight lifted"
            value={String(draft.bodyShare)}
            onChange={(share) => change({ bodyShare: Number(share) })}
            options={[
              { value: '0', label: 'Do not count it' },
              { value: '1', label: 'All of it, like pull-ups' },
              { value: String(PUSH_UP_SHARE), label: 'Part of it, like push-ups' },
            ]}
          />
        </section>
      )}
      {draft.equipment === 'machine' && <SidesField value={draft.oneSide} onChange={(oneSide) => change({ oneSide })} />}
      {draft.equipment === 'machine' && exercise && (
        <SelectField label="Machine" value={draft.machineId ?? ''} onChange={(value) => change({ machineId: value || null })}>
          {!draft.machineId && <option value="">To be chosen</option>}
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
          Delete exercise
        </button>
      )}
    </form>
  )
  const saveButton = (
    <Button type="submit" form="exercise-form">
      Save
    </Button>
  )

  return (
    <>
      <MuscleRoutes name={draft.name.trim() || 'New exercise'} muscles={draft.muscles} onChange={(muscles) => change({ muscles })} base={base}>
        {exercise ? (
          <EditingScreen name={exercise.name} onCancel={cancel} saveButton={saveButton}>
            {fields}
          </EditingScreen>
        ) : (
          <Screen title={machine ? 'New exercise' : KIND_NAMES[draft.equipment]} subtitle={machine && `${machine.model} ${machine.brand}`} onBack={() => goBack()} footer={saveButton}>
            {fields}
          </Screen>
        )}
      </MuscleRoutes>
      {deleting && (
        <ConfirmDialog
          title="Delete the exercise?"
          text={`It will no longer appear among the exercises to choose from. ${usage}`}
          confirm="Delete"
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(false)}
        />
      )}
      {exit.asking && <UnsavedDialog onLeave={exit.leave} onStay={exit.stay} />}
    </>
  )
}
