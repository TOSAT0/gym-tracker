import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Button } from '../components/Button'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EndWorkoutDialog } from '../components/EndWorkoutDialog'
import { PlusIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { db, remove } from '../data/db'
import type { Exercise, Machine, Workout } from '../data/types'
import { updateActive } from '../data/workouts'
import { placeName } from '../lib/labels'
import { useGoBack, useGoHome } from '../lib/navigation'
import { activeEntry, chooseEntry, doneCount, pendingSet } from '../rules/session'

type Props = { workout: Workout; exercises: Exercise[]; machines: Machine[] }

export function WorkoutList({ workout, exercises, machines }: Props) {
  const { pathname } = useLocation()
  const goBack = useGoBack('/allenamento')
  const goHome = useGoHome()
  const [discarding, setDiscarding] = useState(false)
  const [ending, setEnding] = useState(false)
  const empty = workout.entries.length === 0
  const fromList = pathname.endsWith('/elenco')
  const current = activeEntry(workout)

  function open(entryId: string) {
    void updateActive((active) => chooseEntry(active, entryId))
    goBack()
  }

  async function discard() {
    await remove(db.workouts, workout.id)
    goHome()
  }

  return (
    <>
      <Screen
        title={empty ? workout.name : 'Esercizi di oggi'}
        onBack={() => goBack()}
        footer={!empty && <Button onClick={() => goBack()}>Torna alla serie</Button>}
      >
        <p className="hint">{empty ? 'Aggiungi il primo esercizio per cominciare.' : 'Se una macchina è occupata, passa a un altro esercizio. Quello saltato resta in elenco.'}</p>
        <ul className="rows">
          {workout.entries.map((entry) => {
            const exercise = exercises.find(({ id }) => id === entry.exerciseId)
            return (
              <li key={entry.id} className="row">
                <span className="row-text">
                  <strong>{entry.exerciseName}</strong>
                  {exercise && <span>{placeName(exercise, machines.find(({ id }) => id === entry.machineId))}</span>}
                  <span>
                    {doneCount(entry.sets)} serie su {entry.sets.length}
                  </span>
                </span>
                {entry === current ? (
                  <strong className="change">In corso</strong>
                ) : (
                  <button type="button" className="small-button" aria-label={`${pendingSet(entry) < 0 ? 'Rivedi' : 'Vai a'} ${entry.exerciseName}`} onClick={() => open(entry.id)}>
                    {pendingSet(entry) < 0 ? 'Rivedi' : 'Vai'}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
        <Link className="button button-secondary" to="/allenamento/aggiungi" state={{ fromList }}>
          <PlusIcon />
          Aggiungi esercizio
        </Link>
        {!empty && (
          <Button variant="secondary" onClick={() => setEnding(true)}>
            Termina allenamento
          </Button>
        )}
        <button type="button" className="text-button" onClick={() => setDiscarding(true)}>
          Annulla allenamento
        </button>
      </Screen>
      {ending && <EndWorkoutDialog workout={workout} onCancel={() => setEnding(false)} />}
      {discarding && (
        <ConfirmDialog
          title="Annullare l’allenamento?"
          text="Le serie registrate oggi andranno perse. La scheda non cambia."
          confirm="Elimina"
          cancel="Continua"
          onConfirm={discard}
          onCancel={() => setDiscarding(false)}
        />
      )}
    </>
  )
}
