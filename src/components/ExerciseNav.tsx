import type { WorkoutEntry } from '../data/types'
import { count } from '../lib/text'
import { doneCount } from '../rules/session'
import { NextIcon, PreviousIcon } from './icons'

type Props = { before?: WorkoutEntry; after?: WorkoutEntry; onGo: (entryId: string) => void }

/** Shows the sets done if the rest moved to another exercise, which may have the same name. */
const nameOf = ({ exerciseName, cutShort, sets }: WorkoutEntry) => (cutShort ? `${exerciseName}, ${count(doneCount(sets), 'set done', 'sets done')}` : exerciseName)

export function ExerciseNav({ before, after, onGo }: Props) {
  if (!before && !after) return null
  return (
    <nav className="exercise-nav" aria-label="Other exercises">
      {before && (
        <button type="button" onClick={() => onGo(before.id)}>
          <PreviousIcon />
          <span>
            <span>Previous</span>
            <strong>{nameOf(before)}</strong>
          </span>
        </button>
      )}
      {after && (
        <button type="button" className="after" onClick={() => onGo(after.id)}>
          <span>
            <span>Next</span>
            <strong>{nameOf(after)}</strong>
          </span>
          <NextIcon />
        </button>
      )}
    </nav>
  )
}
