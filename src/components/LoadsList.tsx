import { Link, useSearchParams } from 'react-router'
import type { Exercise, Machine, Workout } from '../data/types'
import { exerciseDetail, KIND_NAMES, placeName } from '../lib/labels'
import { trendPath } from '../lib/navigation'
import { formatBest } from '../lib/plans'
import { byName, formatDate, matches } from '../lib/text'
import { buildCatalog } from '../rules/catalog'
import { bestOf, exerciseHistory, measureOf, type TrainedExercise, trainedExercises } from '../rules/history'
import { Collapsible } from './Collapsible'
import { NextIcon } from './icons'
import { MachineCard } from './MachineCard'
import { SearchField } from './SearchField'

type Props = { workouts: Workout[]; exercises: Exercise[]; machines: Machine[] }

/** Exercises already done, under the machine they were done on. */
export function LoadsList({ workouts, exercises, machines }: Props) {
  const [params, setParams] = useSearchParams()
  const query = params.get('search') ?? ''
  const search = (value: string) =>
    setParams(
      (current) => {
        if (value) current.set('search', value)
        else current.delete('search')
        return current
      },
      { replace: true },
    )

  const listed: { exercise: Exercise; trained: TrainedExercise }[] = []
  const removed: TrainedExercise[] = []
  for (const trained of trainedExercises(workouts)) {
    const exercise = exercises.find(({ id }) => id === trained.exerciseId)
    if (exercise && (!trained.machineId || machines.some(({ id }) => id === trained.machineId))) {
      // The exercise may have moved to another machine: what counts here is the one used at the time.
      listed.push({ exercise: { ...exercise, machineId: trained.machineId }, trained })
    } else if (matches(query, trained.name)) removed.push(trained)
  }
  const used = machines.filter(({ id }) => listed.some(({ trained }) => trained.machineId === id))
  const catalog = buildCatalog(
    used,
    listed.map(({ exercise }) => exercise),
    query,
  )
  const nothing = catalog.machines.length + catalog.others.length + removed.length === 0

  const row = (trained: TrainedExercise, detail = '') => {
    const points = exerciseHistory(workouts, trained.exerciseId, trained.machineId)
    const measure = measureOf(points)
    return (
      <Link key={`${trained.exerciseId}/${trained.machineId}`} className="row" to={trendPath(trained.exerciseId, trained.machineId)}>
        <span className="row-text">
          <strong>{trained.name}</strong>
          {detail && <span>{detail}</span>}
          <span>{formatDate(trained.lastAt)}</span>
        </span>
        <span className="best">{formatBest(bestOf(points.at(-1)!, measure), measure)}</span>
        <NextIcon />
      </Link>
    )
  }
  const rowOf = (exercise: Exercise, detail?: string) => row(listed.find((each) => each.exercise === exercise)!.trained, detail)

  return (
    <>
      <SearchField label="Search machine, exercise or muscle" value={query} onChange={search} />
      {query && nothing && <p className="hint">No results. Try another word.</p>}
      {catalog.machines.length > 0 && (
        <Collapsible title={KIND_NAMES.machine} count={catalog.machines.length} storageKey="loads-machine" forceOpen={query !== ''}>
          <ul className="cards">
            {catalog.machines.map(({ machine, exercises: group }) => (
              <li key={machine.id}>
                <MachineCard machine={machine} count={group.length} use="loads" forceOpen={query !== ''}>
                  {group.map((exercise) => rowOf(exercise))}
                </MachineCard>
              </li>
            ))}
          </ul>
        </Collapsible>
      )}
      {catalog.others.map(({ kind, exercises: group }) => (
        <Collapsible key={kind} title={KIND_NAMES[kind]} count={group.length} storageKey={`loads-${kind}`} forceOpen={query !== ''}>
          <ul className="cards">
            {group.map((exercise) => (
              <li key={exercise.id}>{rowOf(exercise, kind === 'freeWeights' ? placeName(exercise) : exerciseDetail(exercise))}</li>
            ))}
          </ul>
        </Collapsible>
      ))}
      {removed.length > 0 && (
        <Collapsible title="Removed from the list" count={removed.length} storageKey="loads-removed" forceOpen={query !== ''}>
          <ul className="cards">
            {removed.toSorted(byName(({ name }) => name)).map((trained) => (
              <li key={`${trained.exerciseId}/${trained.machineId}`}>{row(trained)}</li>
            ))}
          </ul>
        </Collapsible>
      )}
    </>
  )
}
