import type { ReactNode } from 'react'
import { Route, Routes } from 'react-router'
import { Button } from '../components/Button'
import { MuscleLevels } from '../components/MuscleLevels'
import { Screen } from '../components/Screen'
import type { MuscleId } from '../data/muscles'
import type { MuscleTarget } from '../data/types'
import { useGoBack } from '../lib/navigation'
import { makeTarget } from '../rules/activation'
import { MuscleDetail } from './MuscleDetail'
import { MusclePicker } from './MusclePicker'

type Props = {
  name: string
  muscles: MuscleTarget[]
  onChange: (muscles: MuscleTarget[]) => void
  /** Path of the form that contains the muscles. */
  base: string
  children: ReactNode
}

/** An exercise form with its muscle screens. */
export function MuscleRoutes({ name, muscles, onChange, base, children }: Props) {
  const goBack = useGoBack(base)
  const drop = (muscle: MuscleId) => onChange(muscles.filter((target) => target.muscle !== muscle))
  const add = (muscle: MuscleId) => onChange([...muscles, makeTarget(muscle, muscles.length === 0 ? 'high' : 'medium')])
  const replace = (next: MuscleTarget) => onChange(muscles.map((target) => (target.muscle === next.muscle ? next : target)))
  return (
    <Routes>
      <Route index element={children} />
      <Route
        path="muscles"
        element={
          <Screen title="Muscles" subtitle={name} onBack={() => goBack()} footer={<Button onClick={() => goBack()}>Done</Button>}>
            <MuscleLevels muscles={muscles} onChange={onChange} base={`${base}/muscles`} />
          </Screen>
        }
      />
      <Route path="muscles/add" element={<MusclePicker name={name} muscles={muscles} onToggle={(muscle, on) => (on ? add(muscle) : drop(muscle))} fallback={base} />} />
      <Route path="muscles/:muscle" element={<MuscleDetail name={name} muscles={muscles} onChange={replace} onRemove={drop} fallback={base} />} />
    </Routes>
  )
}
