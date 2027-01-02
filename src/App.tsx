import { Navigate, Route, Routes, useLocation } from 'react-router'
import { BodySprite } from './components/BodyFigure'
import { NavBar, SECTIONS } from './components/NavBar'
import { WorkoutTimers } from './components/WorkoutTimers'
import { AddPage } from './pages/AddPage'
import { AppearancePage } from './pages/AppearancePage'
import { Body } from './pages/Body'
import { ChartPicker } from './pages/ChartPicker'
import { DataPage } from './pages/DataPage'
import { ExerciseDetail } from './pages/ExerciseDetail'
import { ExerciseEditor, NewExercise, NewMachineExercise } from './pages/ExerciseEditor'
import { ExerciseList } from './pages/ExerciseList'
import { GoalsPage } from './pages/GoalsPage'
import { History } from './pages/History'
import { MachineDetail } from './pages/MachineDetail'
import { MachinePicker } from './pages/MachinePicker'
import { MachineEditor } from './pages/MachineEditor'
import { Measures } from './pages/Measures'
import { MuscleHistory } from './pages/MuscleHistory'
import { OnlineCopyPage } from './pages/OnlineCopyPage'
import { PlanDetail } from './pages/PlanDetail'
import { PlanEditor } from './pages/PlanEditor'
import { SettingsPage } from './pages/SettingsPage'
import { Trend } from './pages/Trend'
import { WorkoutDetail } from './pages/WorkoutDetail'
import { WorkoutEditor } from './pages/WorkoutEditor'
import { WorkoutRoutes } from './pages/WorkoutRoutes'
import { WorkoutSettings } from './pages/WorkoutSettings'
import { WorkoutSummary } from './pages/WorkoutSummary'
import { Workouts } from './pages/Workouts'

export function App() {
  const { pathname } = useLocation()
  return (
    <div className="app">
      <BodySprite />
      <WorkoutTimers />
      <Routes>
        <Route path="/" element={<Workouts />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/settings/appearance" element={<AppearancePage />} />
        <Route path="/settings/workout" element={<WorkoutSettings />} />
        <Route path="/settings/data" element={<DataPage />} />
        <Route path="/settings/online-copy" element={<OnlineCopyPage />} />
        <Route path="/workout/*" element={<WorkoutRoutes />} />
        <Route path="/plans/new/*" element={<PlanEditor />} />
        <Route path="/plans/:id" element={<PlanDetail />} />
        <Route path="/plans/:id/edit/*" element={<PlanEditor />} />
        <Route path="/exercises" element={<ExerciseList />} />
        <Route path="/exercises/add" element={<AddPage />} />
        <Route path="/exercises/new/machine" element={<MachinePicker />} />
        <Route path="/exercises/new/machine/:machineId/*" element={<NewMachineExercise />} />
        <Route path="/exercises/new/:kind/*" element={<NewExercise />} />
        <Route path="/exercises/:id" element={<ExerciseDetail />} />
        <Route path="/exercises/:id/edit/*" element={<ExerciseEditor />} />
        <Route path="/machines/new/*" element={<MachineEditor />} />
        <Route path="/machines/:id" element={<MachineDetail />} />
        <Route path="/machines/:id/edit/*" element={<MachineEditor />} />
        <Route path="/history" element={<History />} />
        <Route path="/history/goals" element={<GoalsPage />} />
        <Route path="/history/chart" element={<ChartPicker />} />
        <Route path="/history/muscles/:muscle" element={<MuscleHistory />} />
        <Route path="/history/exercises/:exerciseId/:machineId?" element={<Trend />} />
        <Route path="/history/:id" element={<WorkoutDetail />} />
        <Route path="/history/:id/summary" element={<WorkoutSummary />} />
        <Route path="/history/:id/edit" element={<WorkoutEditor />} />
        <Route path="/body" element={<Body />} />
        <Route path="/body/measures" element={<Measures />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {SECTIONS.some((section) => section.to === pathname) && <NavBar />}
    </div>
  )
}
