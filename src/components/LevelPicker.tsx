import type { ActivationLevel } from '../data/types'
import { LEVEL_NAMES, LEVELS } from '../rules/activation'

type Props = {
  label: string
  value: ActivationLevel | null
  onChange: (level: ActivationLevel) => void
}

export function LevelPicker({ label, value, onChange }: Props) {
  return (
    <div role="group" aria-label={label} className="levels">
      {LEVELS.map((level) => (
        <button key={level} type="button" className={`level-${level}`} aria-pressed={level === value} onClick={() => onChange(level)}>
          {LEVEL_NAMES[level]}
        </button>
      ))}
    </div>
  )
}
