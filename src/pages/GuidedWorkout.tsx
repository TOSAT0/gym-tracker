import { useState } from 'react'
import { Link } from 'react-router'
import { BodyFigure } from '../components/BodyFigure'
import { Button } from '../components/Button'
import { Elapsed } from '../components/Elapsed'
import { EndWorkoutDialog } from '../components/EndWorkoutDialog'
import { ExerciseNav } from '../components/ExerciseNav'
import { CheckIcon, CloseIcon, PauseIcon, PlayIcon, PlusIcon, StopIcon } from '../components/icons'
import { MuscleSummary } from '../components/MuscleLevels'
import { Screen } from '../components/Screen'
import { SetRow } from '../components/SetRow'
import { Sheet } from '../components/Sheet'
import { WarmupRows } from '../components/WarmupRows'
import { WorkoutBar } from '../components/WorkoutBar'
import type { Exercise, Machine, Plan, Workout } from '../data/types'
import { planItemOf, updateActive, updatePlanSets } from '../data/workouts'
import { placeName, settingNames } from '../lib/labels'
import { useGoHome } from '../lib/navigation'
import { DEFAULT_TARGET, doneSummary, setText } from '../lib/plans'
import { formatClock } from '../lib/text'
import { useSecondsLeft } from '../lib/useWorkout'
import { exerciseHistory } from '../rules/history'
import { undoReplace } from '../rules/replace'
import {
  activeEntry,
  addSet,
  completeSet,
  currentEntry,
  doneCount,
  pendingSet,
  removeSet,
  reopenSet,
  type Result,
  sessionOf,
  setMode,
  setResult,
  startTimer,
  stopTimer,
  suggest,
  takeEntry,
  toggleRest,
  viewEntry,
} from '../rules/session'
import { completeWarmup, lastWarmup, pendingWarmup, reopenWarmup, skipWarmup, warmupSets } from '../rules/warmup'

type Props = { workout: Workout; workouts: Workout[]; plans: Plan[]; exercises: Exercise[]; machines: Machine[] }

type Panel = { type: 'end' } | { type: 'figure' } | { type: 'add' } | { type: 'remove'; index: number }

export function GuidedWorkout({ workout, workouts, plans, exercises, machines }: Props) {
  const goHome = useGoHome()
  const [panel, setPanel] = useState<Panel | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, Result>>({})
  const { rest, timer, timed } = sessionOf(workout)
  const runningLeft = useSecondsLeft(timer?.endsAt ?? (rest?.stoppedAt === null ? rest.endsAt : undefined))
  const entry = currentEntry(workout)!
  const active = activeEntry(workout)!
  const viewingActive = entry === active
  const exercise = exercises.find(({ id }) => id === entry.exerciseId)
  const machine = machines.find(({ id }) => id === entry.machineId)
  const plan = plans.find(({ id }) => id === workout.planId)
  const planItem = planItemOf(plan, entry)
  const position = workout.entries.indexOf(entry)
  const pending = pendingSet(entry)
  const lastDone = (pending < 0 ? entry.sets.length : pending) - 1
  const warming = pendingWarmup(entry) >= 0
  const last = exerciseHistory(workouts, entry.exerciseId, entry.machineId).at(-1)?.sets ?? []
  const waitingReps = timed !== null && viewingActive

  const keyOf = (index: number) => `${entry.id}/${index}`
  const setDraft = (index: number, value: Result) => setDrafts((all) => ({ ...all, [keyOf(index)]: value }))
  const view = (entryId: string) => void updateActive((current) => viewEntry(current, entryId))

  function valueOf(index: number): Result {
    const draft = drafts[keyOf(index)]
    const waiting = waitingReps && index === pending ? timed : null
    if (draft && !waiting) return draft
    const { result } = entry.sets[index]!
    if (result) return result
    if (timer && viewingActive && index === pending) return { reps: null, seconds: (timer.endsAt - timer.startedAt) / 1000, load: timer.load }
    const { amount, load } = suggest(entry, index, last)
    if (entry.mode === 'reps') return { reps: amount, seconds: null, load }
    if (!waiting) return { reps: null, seconds: amount, load }
    const reps = draft?.reps ?? (last[index] ?? last.at(-1))?.result?.reps ?? DEFAULT_TARGET.reps.target
    return { reps, seconds: waiting.seconds, load: draft?.load ?? waiting.load }
  }

  function change(index: number, value: Result) {
    setDraft(index, value)
    if (entry.sets[index]!.result) void updateActive((current) => setResult(current, entry.id, index, value))
  }

  function take() {
    setEditing(null)
    void updateActive((current) => takeEntry(current, entry.id))
  }

  function check(index: number) {
    const value = valueOf(index)
    setEditing(null)
    if (entry.sets[index]!.result) {
      setDraft(index, value)
      void updateActive((current) => reopenSet(current, entry.id, index))
      return
    }
    if (rest) {
      take()
      return
    }
    setDrafts((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== keyOf(index))))
    if (entry.mode === 'time' && !timed) void updateActive((current) => startTimer(current, entry.id, value.seconds!, value.load, Date.now()))
    else void updateActive((current) => completeSet(current, entry.id, index, value, Date.now()))
  }

  function checkWarmup(index: number) {
    setEditing(null)
    if (index === lastWarmup(entry)) void updateActive((current) => reopenWarmup(current, entry.id))
    else if (rest) take()
    else void updateActive((current) => completeWarmup(current, entry.id, Date.now()))
  }

  function add(inPlan: boolean) {
    setPanel(null)
    void updateActive((current) => addSet(current, entry.id))
    if (inPlan && plan && planItem) void updatePlanSets(plan.id, planItem.id, (sets) => [...sets, { ...sets.at(-1)! }])
  }

  function drop(index: number, inPlan: boolean) {
    setPanel(null)
    setEditing(null)
    setDrafts({})
    void updateActive((current) => removeSet(current, entry.id, index))
    if (inPlan && plan && planItem) void updatePlanSets(plan.id, planItem.id, (sets) => (sets.length > 1 ? sets.toSpliced(index, 1) : sets))
  }

  const canSwap = pending >= 0 && !timer && !timed
  const canChangeMode = exercise?.equipment === 'bodyweight' && !exercise.timeOnly && doneCount(entry.sets) === 0 && !timed
  const otherMode = entry.mode === 'time' ? 'reps' : 'time'

  const activePending = pendingSet(active)
  const activeWarmup = pendingWarmup(active)
  const activeStep = activeWarmup >= 0 ? `warm-up ${activeWarmup + 1} of ${active.warmup!.length}` : `set ${activePending + 1} of ${active.sets.length}`
  const activeText = `${active.exerciseName}, ${activeStep}`
  let bar
  if (timer) {
    bar = (
      <WorkoutBar
        time={formatClock(runningLeft)}
        label="Current set"
        text={activeText}
        left={(1000 * runningLeft) / (timer.endsAt - timer.startedAt)}
        action={{ label: 'Stop and log', icon: <StopIcon />, filled: true, onClick: () => void updateActive((current) => stopTimer(current, Date.now())) }}
        onOpen={() => view(active.id)}
      />
    )
  } else if (activePending < 0) {
    bar = <WorkoutBar time={<CheckIcon />} label="All sets done" text="End workout" left={0} onOpen={() => setPanel({ type: 'end' })} />
  } else if (rest) {
    const stopped = rest.stoppedAt !== null
    const left = rest.stoppedAt === null ? runningLeft : Math.ceil((rest.endsAt - rest.stoppedAt) / 1000)
    const away = !viewingActive && entry.id !== rest.set.entryId
    bar = (
      <WorkoutBar
        time={formatClock(left)}
        label={`${stopped ? 'Timer stopped' : 'Rest'}, ${away ? 'back to' : 'then'}`}
        text={activeText}
        left={(1000 * left) / (rest.endsAt - rest.startedAt)}
        action={{
          label: stopped ? 'Resume the timer' : 'Stop the timer',
          icon: stopped ? <PlayIcon /> : <PauseIcon />,
          filled: stopped,
          onClick: () => void updateActive((current) => toggleRest(current, Date.now())),
        }}
        onOpen={() => view(active.id)}
      />
    )
  } else {
    const label = timed ? 'Enter the reps' : viewingActive ? 'Your turn' : 'Back to'
    bar = <WorkoutBar time={formatClock(0)} label={label} text={activeText} left={0} onOpen={() => view(active.id)} />
  }

  const lastSet = { ...entry.sets.at(-1)!, result: null }

  return (
    <>
      <Screen
        title={entry.exerciseName}
        subtitle={
          <>
            Exercise {position + 1} of {workout.entries.length}
            <Elapsed since={workout.startedAt} />
          </>
        }
        page={entry.id}
        onBack={goHome}
        action={
          <Link className="text-button" to="/workout/list">
            List
          </Link>
        }
      >
        <div className="exercise-now">
          <button type="button" aria-label="Enlarge the muscles" onClick={() => setPanel({ type: 'figure' })}>
            <BodyFigure targets={entry.muscles} width={112} />
          </button>
          <div>
            {exercise && <strong>{placeName(exercise, machine)}</strong>}
            {exercise?.oneSide && <span>One side at a time</span>}
            {exercise && exercise.settings.length > 0 && <span>{settingNames(exercise).join(', ')}</span>}
            <span>{last.length > 0 ? `Last time ${doneSummary(entry, last)}` : 'First time with this exercise'}</span>
            {entry.replaces && <span className="change">Instead of {[entry.replaces.exerciseName, machines.find(({ id }) => id === entry.replaces?.machineId)?.model].filter(Boolean).join(', ')}</span>}
            {canSwap &&
              (entry.replaces && doneCount(entry.sets) === 0 ? (
                <button type="button" className="text-button" onClick={() => void updateActive((current) => undoReplace(current, entry.id))}>
                  Back to the previous one
                </button>
              ) : (
                <Link className="text-button" to={`/workout/replace/${entry.id}`}>
                  Replace
                </Link>
              ))}
          </div>
        </div>
        <ul className="sets">
          {entry.warmup && (
            <WarmupRows
              sets={warmupSets(entry.warmup.length, valueOf(0).load, exercise, machine)}
              done={entry.warmup}
              pending={pendingWarmup(entry)}
              last={lastWarmup(entry)}
              resting={rest !== null}
              disabled={timer !== null || timed !== null}
              onCheck={checkWarmup}
              onSkip={() => void updateActive((current) => skipWarmup(current, entry.id))}
            />
          )}
          {entry.sets.map((set, index) => {
            const isNext = index === pending
            const resting = rest?.set.entryId === entry.id && rest.set.index === index
            const ready = isNext && !rest && !warming
            const asking = isNext && waitingReps
            return (
              <SetRow
                key={keyOf(index)}
                number={index + 1}
                {...{ entry, exercise, machine, set }}
                value={valueOf(index)}
                current={ready}
                focused={ready || resting}
                open={editing === keyOf(index) || asking}
                waitingReps={asking}
                hint={resting ? (rest.stoppedAt === null ? 'done, now rest' : 'done, timer stopped') : undefined}
                disabled={timer !== null || (timed !== null && !viewingActive)}
                checkable={(isNext && !warming) || index === lastDone}
                onToggleEditor={() => (isNext && rest ? take() : setEditing(editing === keyOf(index) ? null : keyOf(index)))}
                onChange={(value) => change(index, value)}
                onCheck={() => check(index)}
              >
                {canChangeMode && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      setDrafts({})
                      void updateActive((current) => setMode(current, entry.id, otherMode, DEFAULT_TARGET[otherMode]))
                    }}
                  >
                    {entry.mode === 'time' ? 'Count reps' : 'Count time'}
                  </button>
                )}
                {entry.sets.length > 1 && !asking && (
                  <button type="button" className="text-button" onClick={() => setPanel({ type: 'remove', index })}>
                    Remove this set
                  </button>
                )}
              </SetRow>
            )
          })}
          <li>
            <button type="button" className="add-set" disabled={timer !== null} onClick={() => (planItem ? setPanel({ type: 'add' }) : add(false))}>
              <span>Add a set</span>
              <PlusIcon />
            </button>
          </li>
        </ul>
      </Screen>
      {bar}
      <ExerciseNav before={workout.entries[position - 1]} after={workout.entries[position + 1]} onGo={view} />
      {panel?.type === 'end' && <EndWorkoutDialog workout={workout} onCancel={() => setPanel(null)} />}
      {panel?.type === 'figure' && (
        <Sheet label="Muscles trained" className="full-sheet" onClose={() => setPanel(null)}>
          <header className="screen-header">
            <div className="screen-title">
              <h1 className="small">{entry.exerciseName}</h1>
              <p>Muscles trained</p>
            </div>
            <button type="button" className="icon-button" aria-label="Close" onClick={() => setPanel(null)}>
              <CloseIcon />
            </button>
          </header>
          <MuscleSummary muscles={entry.muscles} width={350} />
        </Sheet>
      )}
      {panel?.type === 'add' && (
        <SetPanel
          title={`Add set ${entry.sets.length + 1}?`}
          text={`Same as the last one: ${setText(entry, lastSet, true)}. You can change it afterwards.`}
          planName={plan?.name}
          onToday={() => add(false)}
          onPlan={() => add(true)}
          onCancel={() => setPanel(null)}
        />
      )}
      {panel?.type === 'remove' && (
        <SetPanel
          title={`Remove set ${panel.index + 1}?`}
          text={entry.sets[panel.index]?.result ? 'You have already done it: it will not stay in your history.' : 'The other sets do not change.'}
          planName={planItem && planItem.sets.length > 1 && panel.index < planItem.sets.length ? plan?.name : undefined}
          onToday={() => drop(panel.index, false)}
          onPlan={() => drop(panel.index, true)}
          onCancel={() => setPanel(null)}
        />
      )}
    </>
  )
}

type SetPanelProps = {
  title: string
  text: string
  /** Missing if the set cannot be changed in the plan as well. */
  planName?: string
  onToday: () => void
  onPlan: () => void
  onCancel: () => void
}

function SetPanel({ title, text, planName, onToday, onPlan, onCancel }: SetPanelProps) {
  return (
    <Sheet label={title} onClose={onCancel}>
      <h2>{title}</h2>
      <p>{text}</p>
      <Button variant="secondary" onClick={onToday}>
        Only for this workout
      </Button>
      {planName && (
        <Button variant="secondary" onClick={onPlan}>
          Also in the {planName} plan
        </Button>
      )}
      <button type="button" className="text-button" onClick={onCancel}>
        Cancel
      </button>
    </Sheet>
  )
}
