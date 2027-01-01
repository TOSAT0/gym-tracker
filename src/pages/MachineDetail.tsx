import { Link, Navigate, useLocation, useParams } from 'react-router'
import { PlusIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { db } from '../data/db'
import { exerciseDetail, LOAD_NAMES, machineName } from '../lib/labels'
import { useGoBack } from '../lib/navigation'
import { byName, formatDecimal } from '../lib/text'
import { useList } from '../lib/useData'
import { ExerciseLink } from './ExerciseList'

export function MachineDetail() {
  const { id } = useParams()
  const { state } = useLocation()
  const machines = useList(db.machines)
  const exercises = useList(db.exercises)
  const goBack = useGoBack('/esercizi')
  if (!machines || !exercises) return null
  const machine = machines.find((candidate) => candidate.id === id)
  if (!machine) return <Navigate to="/esercizi" replace />
  const linked = exercises.filter((exercise) => exercise.machineId === machine.id).sort(byName((exercise) => exercise.name))
  const edit = `/macchinari/${machine.id}/modifica`

  return (
    <Screen
      title={machine.model}
      onBack={() => goBack(state?.stepsBack)}
      footer={
        <Link className="button button-secondary" to={edit}>
          Modifica
        </Link>
      }
    >
      <p className="hint">{machineName(machine)}</p>
      {machine.loadType !== 'none' && (
        <dl className="settings">
          <div>
            <dt>{LOAD_NAMES[machine.loadType]}</dt>
            <dd>sale di {formatDecimal(machine.loadStep)} kg</dd>
          </div>
        </dl>
      )}
      {machine.notes && <p className="notes">{machine.notes}</p>}
      <section>
        <h2>Esercizi con questa macchina</h2>
        {linked.length === 0 && <p className="hint">Ancora nessuno. Aggiungi quelli che ci fai.</p>}
        <ul className="rows">
          {linked.map((exercise) => (
            <li key={exercise.id}>
              <ExerciseLink exercise={exercise} to={`/esercizi/${exercise.id}`} detail={[exerciseDetail(exercise), exercise.oneSide && 'Un lato alla volta'].filter(Boolean).join('. ')} />
            </li>
          ))}
        </ul>
      </section>
      <Link className="button button-secondary" to={`/esercizi/nuovo/macchinario/${machine.id}`}>
        <PlusIcon />
        {linked.length === 0 ? 'Aggiungi un esercizio' : 'Aggiungi un altro esercizio'}
      </Link>
    </Screen>
  )
}
