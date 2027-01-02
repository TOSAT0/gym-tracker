import { type ReactNode, useState } from 'react'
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
  /** Exercises already in the plan or workout. */
  chosen: string[]
  onPick: (exercise: Exercise) => void
  title?: string
  subtitle?: string
  /** Shown instead of the full list, until a search or a request to see it. */
  suggestions?: ReactNode
}

export function ExercisePicker({ base, machines, exercises, chosen, onPick, title = 'Add exercise', subtitle, suggestions }: Props) {
  const goBack = useGoBack(base)
  const [query, setQuery] = useState('')
  const [showAll, setShowAll] = useState(false)
  const catalog = buildCatalog(machines, exercises, query)
  const withExercises = catalog.machines.filter((item) => item.exercises.length > 0)
  const nothing = withExercises.length + catalog.others.length === 0

  const pickRow = (exercise: Exercise, detail: string) => (
    <button type="button" className="row" key={exercise.id} onClick={() => onPick(exercise)}>
      {!isPlainCardio(exercise) && <BodyFigure targets={exercise.muscles} width={62} />}
      <span className="row-text">
        <strong>{exercise.name}</strong>
        <span>{detail}</span>
        {chosen.includes(exercise.id) && <span className="change">Already listed</span>}
      </span>
      <span className="pick">
        <PlusIcon />
      </span>
    </button>
  )

  if (suggestions && !showAll && query === '') {
    return (
      <Screen title={title} subtitle={subtitle} onBack={() => goBack()}>
        <SearchField label="Search machine, exercise or muscle" value={query} onChange={setQuery} />
        {suggestions}
        <button type="button" className="text-button" onClick={() => setShowAll(true)}>
          Show all exercises
        </button>
      </Screen>
    )
  }

  return (
    <Screen title={title} subtitle={subtitle} onBack={() => goBack()}>
      <SearchField label="Search machine, exercise or muscle" value={query} onChange={setQuery} />
      {nothing && <p className="hint">No results. New exercises are created in the Exercises section.</p>}
      {withExercises.length > 0 && (
        <Collapsible title={KIND_NAMES.machine} count={withExercises.length} storageKey="picker-machine" forceOpen={query !== ''}>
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
        <Collapsible key={kind} title={KIND_NAMES[kind]} count={group.length} storageKey={`picker-${kind}`} forceOpen={query !== ''}>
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
