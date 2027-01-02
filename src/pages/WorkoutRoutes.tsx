import { useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { db } from '../data/db'
import type { Workout } from '../data/types'
import { newEntry, updateActive } from '../data/workouts'
import { useGoBack } from '../lib/navigation'
import { newItem } from '../lib/plans'
import { useList } from '../lib/useData'
import { useActiveWorkout, useKeepAwake } from '../lib/useWorkout'
import { addEntry, doneCount } from '../rules/session'
import { ExercisePicker } from './ExercisePicker'
import { GuidedWorkout } from './GuidedWorkout'
import { ReplacePage } from './ReplacePage'
import { WorkoutList } from './WorkoutList'

export function WorkoutRoutes() {
  useKeepAwake()
  const { state } = useLocation()
  const goBack = useGoBack('/workout')
  const workout = useActiveWorkout()
  const [last, setLast] = useState<Workout>()
  if (workout && workout !== last) setLast(workout)
  const workouts = useList(db.workouts)
  const exercises = useList(db.exercises)
  const machines = useList(db.machines)
  const plans = useList(db.plans)
  if (workout === undefined || !workouts || !exercises || !machines || !plans) return null
  if (!workout) {
    const done = last !== undefined && doneCount(last.entries.flatMap(({ sets }) => sets)) > 0
    return done ? <Navigate to={`/history/${last.id}/summary`} replace state={{ justFinished: true }} /> : <Navigate to="/" replace />
  }
  const catalog = { exercises, machines }

  return (
    <Routes>
      <Route index element={workout.entries.length === 0 ? <WorkoutList workout={workout} {...catalog} /> : <GuidedWorkout workout={workout} workouts={workouts} plans={plans} {...catalog} />} />
      <Route path="list" element={<WorkoutList workout={workout} {...catalog} />} />
      <Route
        path="add"
        element={
          <ExercisePicker
            base="/workout"
            {...catalog}
            chosen={workout.entries.map(({ exerciseId }) => exerciseId)}
            onPick={(exercise) => {
              void updateActive((current) => addEntry(current, newEntry(newItem(exercise), exercise)))
              // From the list, that page is skipped too, going back to the set.
              goBack(state?.fromList ? 2 : 1)
            }}
          />
        }
      />
      <Route path="replace/:entryId" element={<ReplacePage workout={workout} workouts={workouts} {...catalog} />} />
      <Route path="*" element={<Navigate to="/workout" replace />} />
    </Routes>
  )
}
