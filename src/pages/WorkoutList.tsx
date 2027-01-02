import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Button } from '../components/Button'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EndWorkoutDialog } from '../components/EndWorkoutDialog'
import { PlusIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { db, remove } from '../data/db'
import type { Exercise, Machine, Workout } from '../data/types'
import { updateActive } from '../data/workouts'
import { placeName } from '../lib/labels'
import { useGoBack, useGoHome } from '../lib/navigation'
import { activeEntry, chooseEntry, doneCount, pendingSet } from '../rules/session'

type Props = { workout: Workout; exercises: Exercise[]; machines: Machine[] }

export function WorkoutList({ workout, exercises, machines }: Props) {
  const { pathname } = useLocation()
  const goBack = useGoBack('/workout')
  const goHome = useGoHome()
  const [discarding, setDiscarding] = useState(false)
  const [ending, setEnding] = useState(false)
  const empty = workout.entries.length === 0
  const fromList = pathname.endsWith('/list')
  const current = activeEntry(workout)

  function open(entryId: string) {
    void updateActive((active) => chooseEntry(active, entryId))
    goBack()
  }

  async function discard() {
    await remove(db.workouts, workout.id)
    goHome()
  }

  return (
    <>
      <Screen
        title={empty ? workout.name : 'Today’s exercises'}
        onBack={() => goBack()}
        footer={!empty && <Button onClick={() => goBack()}>Back to the set</Button>}
      >
        <p className="hint">{empty ? 'Add the first exercise to start.' : 'If a machine is busy, move on to another exercise and come back later, or open it and replace it.'}</p>
        <ul className="rows">
          {workout.entries.map((entry) => {
            const exercise = exercises.find(({ id }) => id === entry.exerciseId)
            return (
              <li key={entry.id} className="row">
                <span className="row-text">
                  <strong>{entry.exerciseName}</strong>
                  {exercise && <span>{placeName(exercise, machines.find(({ id }) => id === entry.machineId))}</span>}
                  <span>
                    Sets done: {doneCount(entry.sets)} of {entry.sets.length}
                  </span>
                </span>
                {entry === current ? (
                  <strong className="change">In progress</strong>
                ) : (
                  <button type="button" className="small-button" aria-label={`${pendingSet(entry) < 0 ? 'Review' : 'Go to'} ${entry.exerciseName}`} onClick={() => open(entry.id)}>
                    {pendingSet(entry) < 0 ? 'Review' : 'Go'}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
        <Link className="button button-secondary" to="/workout/add" state={{ fromList }}>
          <PlusIcon />
          Add exercise
        </Link>
        {!empty && (
          <Button variant="secondary" onClick={() => setEnding(true)}>
            End workout
          </Button>
        )}
        <button type="button" className="text-button" onClick={() => setDiscarding(true)}>
          Cancel workout
        </button>
      </Screen>
      {ending && <EndWorkoutDialog workout={workout} onCancel={() => setEnding(false)} />}
      {discarding && (
        <ConfirmDialog
          title="Cancel the workout?"
          text="The sets logged today will be lost. The plan does not change."
          confirm="Delete"
          cancel="Continue"
          onConfirm={discard}
          onCancel={() => setDiscarding(false)}
        />
      )}
    </>
  )
}
