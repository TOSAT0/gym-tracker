import type { WorkoutEntry } from '../data/types'
import { BackIcon, NextIcon } from './icons'

type Props = { before?: WorkoutEntry; after?: WorkoutEntry; onGo: (entryId: string) => void }

export function ExerciseNav({ before, after, onGo }: Props) {
  if (!before && !after) return null
  return (
    <nav className="exercise-nav" aria-label="Altri esercizi">
      {before && (
        <button type="button" onClick={() => onGo(before.id)}>
          <BackIcon />
          <span>
            <span>Precedente</span>
            <strong>{before.exerciseName}</strong>
          </span>
        </button>
      )}
      {after && (
        <button type="button" className="after" onClick={() => onGo(after.id)}>
          <span>
            <span>Prossimo</span>
            <strong>{after.exerciseName}</strong>
          </span>
          <NextIcon />
        </button>
      )}
    </nav>
  )
}
