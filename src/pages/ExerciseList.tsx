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
  const query = params.get('cerca') ?? ''
  if (!machines || !exercises) return null

  const catalog = buildCatalog(machines, exercises, query)
  const nothing = catalog.machines.length + catalog.others.length === 0
  return (
    <Screen
      title="Esercizi"
      action={
        <Link className="icon-button" to="/esercizi/aggiungi" aria-label="Aggiungi">
          <PlusIcon />
        </Link>
      }
    >
      <SearchField label="Cerca macchina, esercizio o muscolo" value={query} onChange={(value) => setParams(value ? { cerca: value } : {}, { replace: true })} />
      {query && nothing && <p className="hint">Nessun risultato. Prova con un’altra parola.</p>}
      {(catalog.machines.length > 0 || machines.length === 0) && (
        <Collapsible title={KIND_NAMES.machine} count={catalog.machines.length} storageKey="machine" forceOpen={query !== ''}>
          {machines.length === 0 && <p className="hint">Aggiungi con il + le macchine della tua palestra: sotto ognuna trovi gli esercizi che ci fai.</p>}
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
  const to = `/macchinari/${machine.id}`
  return (
    <MachineCard machine={machine} count={exercises.length} to={to} forceOpen={forceOpen}>
      {exercises.map((exercise) => (
        <ExerciseLink key={exercise.id} exercise={exercise} detail={exerciseDetail(exercise)} />
      ))}
    </MachineCard>
  )
}

type LinkProps = { exercise: Exercise; to?: string; detail: string }

export function ExerciseLink({ exercise, to = `/esercizi/${exercise.id}`, detail }: LinkProps) {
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
