import { Navigate, Route, Routes, useLocation } from 'react-router'
import { BodySprite } from './components/BodyFigure'
import { NavBar, SECTIONS } from './components/NavBar'
import { WorkoutTimers } from './components/WorkoutTimers'
import { AddPage } from './pages/AddPage'
import { ChartPicker } from './pages/ChartPicker'
import { ExerciseDetail } from './pages/ExerciseDetail'
import { ExerciseEditor, NewExercise, NewMachineExercise } from './pages/ExerciseEditor'
import { ExerciseList } from './pages/ExerciseList'
import { History } from './pages/History'
import { MachineDetail } from './pages/MachineDetail'
import { MachinePicker } from './pages/MachinePicker'
import { MachineEditor } from './pages/MachineEditor'
import { MuscleHistory } from './pages/MuscleHistory'
import { OnlineCopyPage } from './pages/OnlineCopyPage'
import { PlanDetail } from './pages/PlanDetail'
import { PlanEditor } from './pages/PlanEditor'
import { SettingsPage } from './pages/SettingsPage'
import { Trend } from './pages/Trend'
import { WorkoutDetail } from './pages/WorkoutDetail'
import { WorkoutEditor } from './pages/WorkoutEditor'
import { WorkoutRoutes } from './pages/WorkoutRoutes'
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
        <Route path="/impostazioni" element={<SettingsPage />} />
        <Route path="/impostazioni/copia-online" element={<OnlineCopyPage />} />
        <Route path="/allenamento/*" element={<WorkoutRoutes />} />
        <Route path="/schede/nuova/*" element={<PlanEditor />} />
        <Route path="/schede/:id" element={<PlanDetail />} />
        <Route path="/schede/:id/modifica/*" element={<PlanEditor />} />
        <Route path="/esercizi" element={<ExerciseList />} />
        <Route path="/esercizi/aggiungi" element={<AddPage />} />
        <Route path="/esercizi/nuovo/macchinario" element={<MachinePicker />} />
        <Route path="/esercizi/nuovo/macchinario/:machineId/*" element={<NewMachineExercise />} />
        <Route path="/esercizi/nuovo/:kind/*" element={<NewExercise />} />
        <Route path="/esercizi/:id" element={<ExerciseDetail />} />
        <Route path="/esercizi/:id/modifica/*" element={<ExerciseEditor />} />
        <Route path="/macchinari/nuovo/*" element={<MachineEditor />} />
        <Route path="/macchinari/:id" element={<MachineDetail />} />
        <Route path="/macchinari/:id/modifica/*" element={<MachineEditor />} />
        <Route path="/storico" element={<History />} />
        <Route path="/storico/grafico" element={<ChartPicker />} />
        <Route path="/storico/muscoli/:muscle" element={<MuscleHistory />} />
        <Route path="/storico/esercizi/:exerciseId/:machineId?" element={<Trend />} />
        <Route path="/storico/:id" element={<WorkoutDetail />} />
        <Route path="/storico/:id/riepilogo" element={<WorkoutSummary />} />
        <Route path="/storico/:id/modifica" element={<WorkoutEditor />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {SECTIONS.some((section) => section.to === pathname) && <NavBar />}
    </div>
  )
}
