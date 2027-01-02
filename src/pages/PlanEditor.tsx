import { type FormEvent, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router'
import { Button } from '../components/Button'
import { ConfirmDialog, UnsavedDialog } from '../components/ConfirmDialog'
import { Field } from '../components/Field'
import { PlusIcon } from '../components/icons'
import { EditingScreen, Screen } from '../components/Screen'
import { SetsSummary } from '../components/SetsSummary'
import { SortableList } from '../components/SortableList'
import { db, remove, save } from '../data/db'
import type { Exercise, Machine, Plan, PlanItem } from '../data/types'
import { placeName } from '../lib/labels'
import { useGoBack, useUnsavedChanges } from '../lib/navigation'
import { copyPlan, loadSummary, moveItem, newItem, type PlanDraft, planSummary } from '../lib/plans'
import { useList } from '../lib/useData'
import { estimateDuration } from '../rules/duration'
import { ExercisePicker } from './ExercisePicker'
import { PlanItemEditor } from './PlanItemEditor'

export function PlanEditor() {
  const { id } = useParams()
  const { state } = useLocation()
  const plans = useList(db.plans)
  const exercises = useList(db.exercises)
  const machines = useList(db.machines)
  if (!plans || !exercises || !machines) return null
  const plan = plans.find((candidate) => candidate.id === id)
  if (id && !plan) return <Navigate to="/" replace />
  const source = plans.find((candidate) => candidate.id === state?.copyOf)
  const start = plan ? { id: plan.id, name: plan.name, items: plan.items } : source ? copyPlan(source) : { name: '', items: [] }
  return <PlanForm plan={plan} start={start} exercises={exercises} machines={machines} />
}

type FormProps = { plan?: Plan; start: PlanDraft; exercises: Exercise[]; machines: Machine[] }

function PlanForm({ plan, start, exercises, machines }: FormProps) {
  const base = plan ? `/plans/${plan.id}/edit` : '/plans/new'
  const navigate = useNavigate()
  const goBack = useGoBack('/')
  const exerciseOf = (item: PlanItem) => exercises.find(({ id }) => id === item.exerciseId)
  const machineOf = (exercise: Exercise) => machines.find(({ id }) => id === exercise.machineId)
  const [initial] = useState(() => ({ ...start, items: start.items.filter(exerciseOf) }))
  const [draft, setDraft] = useState(initial)
  const [deleting, setDeleting] = useState(false)
  const exit = useUnsavedChanges(JSON.stringify(draft) !== JSON.stringify(initial), base)
  const change = (part: Partial<PlanDraft>) => setDraft((current) => ({ ...current, ...part }))

  async function submit(event: FormEvent) {
    event.preventDefault()
    const saved = await save(db.plans, { ...draft, name: draft.name.trim() })
    exit.allowExit()
    if (plan) goBack()
    else void navigate(`/plans/${saved.id}`, { replace: true })
  }

  function cancel() {
    exit.allowExit()
    goBack()
  }

  async function confirmDelete() {
    if (!plan) return
    exit.allowExit()
    // Also skips the plan page, which no longer exists.
    goBack(2)
    await remove(db.plans, plan.id)
  }

  function add(exercise: Exercise) {
    change({ items: [...draft.items, newItem(exercise)] })
    void navigate(`${base}/exercises/${draft.items.length}`, { replace: true })
  }

  const fields = (
    <form id="plan-form" className="form" onSubmit={submit}>
      <Field label="Name" required pattern=".*\S.*" placeholder="For example Push" value={draft.name} onChange={(event) => change({ name: event.target.value })} />
      <section className="group">
        <h2>Exercises</h2>
        <p className="hint">{planSummary(draft.items.length, estimateDuration(draft.items))}</p>
        <SortableList
          items={draft.items}
          keyOf={({ id }) => id}
          nameOf={(item) => exerciseOf(item)?.name ?? ''}
          onMove={(from, to) => change({ items: moveItem(draft.items, from, to) })}
        >
          {(item, index) => {
            const exercise = exerciseOf(item)
            return (
              exercise && (
                <Link className="row" to={`${base}/exercises/${index}`}>
                  <span className="row-text">
                    <strong>{exercise.name}</strong>
                    <span>{placeName(exercise, machineOf(exercise))}</span>
                    {loadSummary(item) && <span>{loadSummary(item)}</span>}
                  </span>
                  <SetsSummary item={item} />
                </Link>
              )
            )
          }}
        </SortableList>
      </section>
      <Link className="button button-secondary" to={`${base}/add`}>
        <PlusIcon />
        Add exercise
      </Link>
      {plan && (
        <button type="button" className="text-button" onClick={() => setDeleting(true)}>
          Delete plan
        </button>
      )}
    </form>
  )
  const saveButton = (
    <Button type="submit" form="plan-form">
      Save
    </Button>
  )

  return (
    <>
      <Routes>
        <Route
          index
          element={
            plan ? (
              <EditingScreen name={plan.name} onCancel={cancel} saveButton={saveButton}>
                {fields}
              </EditingScreen>
            ) : (
              <Screen title="New plan" onBack={() => goBack()} footer={saveButton}>
                {fields}
              </Screen>
            )
          }
        />
        <Route
          path="add"
          element={<ExercisePicker base={base} machines={machines} exercises={exercises} chosen={draft.items.map(({ exerciseId }) => exerciseId)} onPick={add} />}
        />
        <Route
          path="exercises/:index"
          element={
            <PlanItemEditor
              base={base}
              items={draft.items}
              exerciseOf={exerciseOf}
              machineOf={machineOf}
              onChange={(index, item) => change({ items: draft.items.with(index, item) })}
              onRemove={(index) => change({ items: draft.items.toSpliced(index, 1) })}
            />
          }
        />
      </Routes>
      {deleting && (
        <ConfirmDialog
          title="Delete the plan?"
          text="Its exercises stay in the Exercises section."
          confirm="Delete"
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(false)}
        />
      )}
      {exit.asking && <UnsavedDialog onLeave={exit.leave} onStay={exit.stay} />}
    </>
  )
}
