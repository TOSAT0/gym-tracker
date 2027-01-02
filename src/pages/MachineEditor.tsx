import { type FormEvent, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { Button } from '../components/Button'
import { Choice } from '../components/Choice'
import { ConfirmDialog, UnsavedDialog } from '../components/ConfirmDialog'
import { Field, NotesField } from '../components/Field'
import { EditingScreen, Screen } from '../components/Screen'
import { db, removeMachine, save } from '../data/db'
import type { LoadType, Machine } from '../data/types'
import { LOAD_NAMES } from '../lib/labels'
import { useGoBack, useUnsavedChanges } from '../lib/navigation'
import { usedInPlans } from '../lib/plans'
import { formatDecimal, parseDecimal } from '../lib/text'
import { useList } from '../lib/useData'

export function MachineEditor() {
  const { id } = useParams()
  const machines = useList(db.machines)
  const exercises = useList(db.exercises)
  const plans = useList(db.plans)
  if (!machines || !exercises || !plans) return null
  const machine = machines.find((candidate) => candidate.id === id)
  if (id && !machine) return <Navigate to="/exercises" replace />
  const linked = exercises.filter(({ machineId }) => machineId !== null && machineId === machine?.id)
  return (
    <MachineForm
      machine={machine}
      usage={usedInPlans(plans, linked.map((exercise) => exercise.id))}
      brands={[...new Set(machines.map(({ brand }) => brand))]}
    />
  )
}

const LOAD_TYPES: LoadType[] = ['stack', 'plates', 'none']

const NOT_BLANK = '.*\\S.*'

type FormProps = { machine?: Machine; usage: string; brands: string[] }

function MachineForm({ machine, usage, brands }: FormProps) {
  const base = machine ? `/machines/${machine.id}/edit` : '/machines/new'
  const goBack = useGoBack('/exercises')
  const navigate = useNavigate()
  const { state } = useLocation()
  const [stepsToExit] = useState<number>(state?.stepsToExit ?? 1)
  const [initial] = useState(() => ({
    brand: machine?.brand ?? '',
    model: machine?.model ?? '',
    line: machine?.line ?? '',
    loadType: machine?.loadType ?? ('stack' as LoadType),
    loadStep: formatDecimal(machine?.loadStep ?? 2.5),
    notes: machine?.notes ?? '',
  }))
  const [draft, setDraft] = useState(initial)
  const [deleting, setDeleting] = useState(false)
  const exit = useUnsavedChanges(JSON.stringify(draft) !== JSON.stringify(initial), base)

  const change = (part: Partial<typeof draft>) => setDraft((current) => ({ ...current, ...part }))

  async function submit(event: FormEvent) {
    event.preventDefault()
    const saved = await save(db.machines, {
      id: machine?.id,
      brand: draft.brand.trim(),
      model: draft.model.trim(),
      line: draft.line.trim(),
      loadType: draft.loadType,
      loadStep: parseDecimal(draft.loadStep) ?? 2.5,
      notes: draft.notes.trim(),
    })
    exit.allowExit()
    // A new machine opens right away, to add its exercises.
    if (machine) goBack()
    else void navigate(`/machines/${saved.id}`, { replace: true, state: { stepsBack: stepsToExit } })
  }

  function cancel() {
    exit.allowExit()
    goBack()
  }

  async function confirmDelete() {
    if (!machine) return
    exit.allowExit()
    // Also skips the machine page, which no longer exists.
    goBack(2)
    await removeMachine(db, machine.id)
  }

  const fields = (
    <form id="machine-form" className="form" onSubmit={submit}>
      <Field label="Machine name" required pattern={NOT_BLANK} value={draft.model} onChange={(event) => change({ model: event.target.value })} />
      <div className="pair">
        <Field label="Brand" list="brands" required pattern={NOT_BLANK} value={draft.brand} onChange={(event) => change({ brand: event.target.value })} />
        <Field label="Line (optional)" value={draft.line} onChange={(event) => change({ line: event.target.value })} />
      </div>
      <datalist id="brands">
        {brands.map((brand) => (
          <option key={brand} value={brand} />
        ))}
      </datalist>
      <section className="group">
        <h2>How it is loaded</h2>
        <Choice
          label="How it is loaded"
          variant="tabs"
          value={draft.loadType}
          options={LOAD_TYPES.map((value) => ({ value, label: LOAD_NAMES[value] }))}
          onChange={(loadType) => change({ loadType })}
        />
        {draft.loadType !== 'none' && (
          <>
            <Field
              label={draft.loadType === 'stack' ? 'Step of the weight stack (kg)' : 'Smallest increase (kg)'}
              inputMode="decimal"
              required
              pattern="\s*(0*[1-9]\d*([.,]\d+)?|0*[.,]0*[1-9]\d*)\s*"
              title="A number greater than zero, for example 2.5"
              value={draft.loadStep}
              onChange={(event) => change({ loadStep: event.target.value })}
            />
            <p className="hint">
              {draft.loadType === 'stack'
                ? 'The difference between one position and the next. Add-on weights do not count.'
                : 'With two 1.25 kg plates, one per side, it is 2.5 kg. If you log the weight of one side only, 1.25 kg.'}
            </p>
          </>
        )}
      </section>
      <NotesField value={draft.notes} onChange={(notes) => change({ notes })} />
      {machine && (
        <button type="button" className="text-button" onClick={() => setDeleting(true)}>
          Delete machine
        </button>
      )}
    </form>
  )
  const saveButton = (
    <Button type="submit" form="machine-form">
      Save
    </Button>
  )

  return (
    <>
      {machine ? (
        <EditingScreen name={machine.model} onCancel={cancel} saveButton={saveButton}>
          {fields}
        </EditingScreen>
      ) : (
        <Screen title="New machine" onBack={() => goBack()} footer={saveButton}>
          {fields}
        </Screen>
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete the machine?"
          text={`Its exercises will be deleted too. ${usage}`}
          confirm="Delete"
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(false)}
        />
      )}
      {exit.asking && <UnsavedDialog onLeave={exit.leave} onStay={exit.stay} />}
    </>
  )
}
