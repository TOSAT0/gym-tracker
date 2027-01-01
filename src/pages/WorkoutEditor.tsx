import { type FormEvent, useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { Button } from '../components/Button'
import { ConfirmDialog, UnsavedDialog } from '../components/ConfirmDialog'
import { CloseIcon } from '../components/icons'
import { NumberBox } from '../components/NumberBox'
import { EditingScreen } from '../components/Screen'
import { TimeStepper } from '../components/Stepper'
import { db, remove, save } from '../data/db'
import type { LoggedSet, Workout } from '../data/types'
import { useGoBack, useUnsavedChanges } from '../lib/navigation'
import { useList } from '../lib/useData'
import { isFinished } from '../rules/history'

export function WorkoutEditor() {
  const { id } = useParams()
  const workouts = useList(db.workouts)
  if (!workouts) return null
  const workout = workouts.find((candidate) => candidate.id === id && isFinished(candidate))
  return workout ? <WorkoutForm workout={workout} /> : <Navigate to="/storico" replace />
}

function WorkoutForm({ workout }: { workout: Workout }) {
  const goBack = useGoBack(`/storico/${workout.id}`)
  const [entries, setEntries] = useState(workout.entries)
  const [deleting, setDeleting] = useState(false)
  const exit = useUnsavedChanges(entries !== workout.entries, `/storico/${workout.id}/modifica`)
  const left = entries.flatMap(({ sets }) => sets).filter(({ result }) => result !== null).length

  const change = (entryId: string, index: number, result: LoggedSet['result']) =>
    setEntries((all) => all.map((entry) => (entry.id === entryId ? { ...entry, sets: entry.sets.map((set, i) => (i === index ? { ...set, result } : set)) } : entry)))

  async function submit(event: FormEvent) {
    event.preventDefault()
    await save(db.workouts, { ...workout, entries })
    exit.allowExit()
    goBack()
  }

  async function confirmDelete() {
    exit.allowExit()
    // Salta anche la pagina dell'allenamento, che non esiste più.
    goBack(2)
    await remove(db.workouts, workout.id)
  }

  return (
    <>
      <EditingScreen
        name={workout.name}
        onCancel={() => {
          exit.allowExit()
          goBack()
        }}
        saveButton={
          <Button type="submit" form="workout-form">
            Salva
          </Button>
        }
      >
        <form id="workout-form" className="form" onSubmit={submit}>
          {entries.map((entry) => {
            const done = entry.sets.flatMap((set, index) => (set.result ? { index, result: set.result } : []))
            return (
              done.length > 0 && (
                <section key={entry.id} className="group">
                  <h2>{entry.exerciseName}</h2>
                  <ul className="sets">
                    {done.map(({ index, result }, position) => {
                      const name = `${entry.exerciseName}, serie ${position + 1}`
                      return (
                        <li key={index} className="set set-row planned">
                          <span className="set-number">{position + 1}</span>
                          <div className="planned-values">
                            {result.seconds !== null && (
                              <TimeStepper label={`Durata ${name}`} min={1} value={result.seconds} onChange={(seconds) => change(entry.id, index, { ...result, seconds })} />
                            )}
                            {result.reps !== null && (
                              <NumberBox label={`Ripetizioni ${name}`} integer min={0} value={result.reps} onChange={(reps) => change(entry.id, index, { ...result, reps })} />
                            )}
                            <span>x</span>
                            <NumberBox label={`Carico ${name}`} min={0} value={result.load} onChange={(load) => change(entry.id, index, { ...result, load })} />
                            <span>kg</span>
                          </div>
                          <button type="button" className="remove-set" aria-label={`Togli ${name}`} disabled={left === 1} onClick={() => change(entry.id, index, null)}>
                            <CloseIcon />
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )
            )
          })}
          <button type="button" className="text-button" onClick={() => setDeleting(true)}>
            Elimina allenamento
          </button>
        </form>
      </EditingScreen>
      {deleting && (
        <ConfirmDialog
          title="Eliminare l’allenamento?"
          text="Sparirà dallo storico, con le sue serie e i suoi carichi."
          confirm="Elimina"
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(false)}
        />
      )}
      {exit.asking && <UnsavedDialog onLeave={exit.leave} onStay={exit.stay} />}
    </>
  )
}
