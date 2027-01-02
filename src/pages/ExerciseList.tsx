import { Link, useSearchParams } from 'react-router'
import { BodyFigure } from '../components/BodyFigure'
import { Collapsible } from '../components/Collapsible'
import { MachineCard } from '../components/MachineCard'
import { NextIcon, PlusIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { SearchField } from '../components/SearchField'
import { db } from '../data/db'
import type { Exercise } from '../data/types'
import { exerciseDetail, isPlainCardio, KIND_NAMES, placeName } from '../lib/labels'
import { useList } from '../lib/useData'
import { buildCatalog, type MachineItem } from '../rules/catalog'

export function ExerciseList() {
  const machines = useList(db.machines)
  const exercises = useList(db.exercises)
  const [params, setParams] = useSearchParams()
  const query = params.get('search') ?? ''
  if (!machines || !exercises) return null

  const catalog = buildCatalog(machines, exercises, query)
  const nothing = catalog.machines.length + catalog.others.length === 0
  return (
    <Screen
      title="Exercises"
      action={
        <Link className="icon-button" to="/exercises/add" aria-label="Add">
          <PlusIcon />
        </Link>
      }
    >
      <SearchField label="Search machine, exercise or muscle" value={query} onChange={(value) => setParams(value ? { search: value } : {}, { replace: true })} />
      {query && nothing && <p className="hint">No results. Try another word.</p>}
      {(catalog.machines.length > 0 || machines.length === 0) && (
        <Collapsible title={KIND_NAMES.machine} count={catalog.machines.length} storageKey="machine" forceOpen={query !== ''}>
          {machines.length === 0 && <p className="hint">Start with the + button: add the machines of your gym, then the exercises you do on each one.</p>}
          <ul className="cards">
            {catalog.machines.map((item) => (
              <li key={item.machine.id}>
                <MachineEntry {...item} forceOpen={query !== ''} />
              </li>
            ))}
          </ul>
        </Collapsible>
      )}
      {catalog.others.map(({ kind, exercises: group }) => (
        <Collapsible key={kind} title={KIND_NAMES[kind]} count={group.length} storageKey={kind} forceOpen={query !== ''}>
          <ul className="cards">
            {group.map((exercise) => (
              <li key={exercise.id}>
                <ExerciseLink exercise={exercise} detail={kind === 'freeWeights' ? placeName(exercise) : exerciseDetail(exercise)} />
              </li>
            ))}
          </ul>
        </Collapsible>
      ))}
    </Screen>
  )
}

function MachineEntry({ machine, exercises, forceOpen }: MachineItem & { forceOpen: boolean }) {
  const to = `/machines/${machine.id}`
  return (
    <MachineCard machine={machine} count={exercises.length} to={to} forceOpen={forceOpen}>
      {exercises.map((exercise) => (
        <ExerciseLink key={exercise.id} exercise={exercise} detail={exerciseDetail(exercise)} />
      ))}
    </MachineCard>
  )
}

type LinkProps = { exercise: Exercise; to?: string; detail: string }

export function ExerciseLink({ exercise, to = `/exercises/${exercise.id}`, detail }: LinkProps) {
  return (
    <Link className="row" to={to}>
      {!isPlainCardio(exercise) && <BodyFigure targets={exercise.muscles} width={62} />}
      <span className="row-text">
        <strong>{exercise.name}</strong>
        {detail && <span>{detail}</span>}
      </span>
      <NextIcon />
    </Link>
  )
}
