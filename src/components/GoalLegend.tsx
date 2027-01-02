import type { ActivationLevel } from '../data/types'

const LEVELS: { level: ActivationLevel; name: string }[] = [
  { level: 'high', name: 'Reached' },
  { level: 'medium', name: 'Half or more' },
  { level: 'low', name: 'Below half' },
]

export const levelColor = (level: ActivationLevel) => `var(--level-${level})`

/** What the colours mean with respect to the goal. */
export function GoalLegend() {
  return (
    <div className="legend">
      {LEVELS.map(({ level, name }) => (
        <span key={level}>
          <i className={`dot level-${level}`} />
          {name}
        </span>
      ))}
    </div>
  )
}
