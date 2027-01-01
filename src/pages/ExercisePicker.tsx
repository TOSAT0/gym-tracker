import { useState } from 'react'
import { BodyFigure } from '../components/BodyFigure'
import { Collapsible } from '../components/Collapsible'
import { PlusIcon } from '../components/icons'
import { MachineCard } from '../components/MachineCard'
import { Screen } from '../components/Screen'
import { SearchField } from '../components/SearchField'
import type { Exercise, Machine } from '../data/types'
import { exerciseDetail, isPlainCardio, KIND_NAMES, placeName } from '../lib/labels'
import { useGoBack } from '../lib/navigation'
import { buildCatalog } from '../rules/catalog'

type Props = {
  base: string
  machines: Machine[]
  exercises: Exercise[]
  /** Esercizi già presenti nella scheda o nell'allenamento. */
  chosen: string[]
  onPick: (exercise: Exercise) => void
}

export function ExercisePicker({ base, machines, exercises, chosen, onPick }: Props) {
  const goBack = useGoBack(base)
  const [query, setQuery] = useState('')
  const catalog = buildCatalog(machines, exercises, query)
  const withExercises = catalog.machines.filter((item) => item.exercises.length > 0)
  const nothing = withExercises.length + catalog.others.length === 0

  const pickRow = (exercise: Exercise, detail: string) => (
    <button type="button" className="row" key={exercise.id} onClick={() => onPick(exercise)}>
      {!isPlainCardio(exercise) && <BodyFigure targets={exercise.muscles} width={62} />}
      <span className="row-text">
        <strong>{exercise.name}</strong>
        <span>{detail}</span>
        {chosen.includes(exercise.id) && <span className="change">Già in elenco</span>}
      </span>
      <span className="pick">
        <PlusIcon />
      </span>
    </button>
  )

  return (
    <Screen title="Aggiungi esercizio" onBack={() => goBack()}>
      <SearchField label="Cerca macchina, esercizio o muscolo" value={query} onChange={setQuery} />
      {nothing && <p className="hint">Nessun risultato. Gli esercizi nuovi si creano nella sezione Esercizi.</p>}
      {withExercises.length > 0 && (
        <Collapsible title={KIND_NAMES.machine} count={withExercises.length} storageKey="scelta-machine" forceOpen={query !== ''}>
          <ul className="cards">
            {withExercises.map(({ machine, exercises: own }) => (
              <li key={machine.id}>
                <MachineCard machine={machine} count={own.length} forceOpen={query !== ''}>
                  {own.map((exercise) => pickRow(exercise, exerciseDetail(exercise)))}
                </MachineCard>
              </li>
            ))}
          </ul>
        </Collapsible>
      )}
      {catalog.others.map(({ kind, exercises: group }) => (
        <Collapsible key={kind} title={KIND_NAMES[kind]} count={group.length} storageKey={`scelta-${kind}`} forceOpen={query !== ''}>
          <ul className="cards">
            {group.map((exercise) => (
              <li key={exercise.id}>{pickRow(exercise, kind === 'freeWeights' ? placeName(exercise) : exerciseDetail(exercise))}</li>
            ))}
          </ul>
        </Collapsible>
      ))}
    </Screen>
  )
}
