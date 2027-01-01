import { useState } from 'react'
import { Button } from '../components/Button'
import { Screen } from '../components/Screen'
import { SearchField } from '../components/SearchField'
import { MUSCLE_IDS, type MuscleId, muscleInfo } from '../data/muscles'
import type { MuscleTarget } from '../data/types'
import { useGoBack } from '../lib/navigation'
import { matches } from '../lib/text'

type Props = {
  name: string
  muscles: MuscleTarget[]
  onToggle: (muscle: MuscleId, on: boolean) => void
  fallback: string
}

const AREAS = [...new Set(MUSCLE_IDS.map((id) => muscleInfo(id).area))]

export function MusclePicker({ name, muscles, onToggle, fallback }: Props) {
  const goBack = useGoBack(fallback)
  const [query, setQuery] = useState('')
  const found = MUSCLE_IDS.filter((id) => {
    const { name: muscleName, area, heads = {} } = muscleInfo(id)
    return matches(query, muscleName, area, ...Object.values(heads))
  })
  return (
    <Screen title="Aggiungi un muscolo" subtitle={name} onBack={() => goBack()} footer={<Button onClick={() => goBack()}>Fatto</Button>}>
      <SearchField label="Cerca un muscolo o un fascio" value={query} onChange={setQuery} />
      {found.length === 0 && <p className="hint">Nessun muscolo con questo nome.</p>}
      {AREAS.map((area) => {
        const ids = found.filter((id) => muscleInfo(id).area === area)
        if (ids.length === 0) return null
        return (
          <section key={area} className="group">
            <h2>{area}</h2>
            <div className="chips">
              {ids.map((id) => {
                const on = muscles.some((target) => target.muscle === id)
                return (
                  <button key={id} type="button" aria-pressed={on} onClick={() => onToggle(id, !on)}>
                    {muscleInfo(id).name}
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
    </Screen>
  )
}
