import { formatDecimal } from '../lib/text'
import { WARMUP_REPS, type WarmupSet } from '../rules/warmup'
import { CheckIcon } from './icons'

type Props = {
  sets: WarmupSet[]
  done: boolean[]
  /** Next one to do, or -1. */
  pending: number
  /** Last one done, which can still be reopened, or -1. */
  last: number
  resting: boolean
  disabled: boolean
  onCheck: (index: number) => void
  onSkip: () => void
}

/** Warm-up sets, before the ones that count. */
export function WarmupRows({ sets, done, pending, last, resting, disabled, onCheck, onSkip }: Props) {
  return (
    <>
      <li className="warmup-head">
        <span>Warm-up</span>
        {pending >= 0 && (
          <button type="button" className="text-button" disabled={disabled} onClick={onSkip}>
            Skip
          </button>
        )}
      </li>
      {sets.map(({ share, load }, index) => {
        const current = index === pending && !resting
        const text = load > 0 ? `${WARMUP_REPS} x ${formatDecimal(load)} kg` : `${WARMUP_REPS} reps`
        return (
          <li key={share} className={current ? 'set warmup current' : 'set warmup'} aria-current={current ? 'step' : undefined}>
            <div className="set-row">
              <span className="set-number">R</span>
              <div className="set-values">
                <strong>{text}</strong>
                {(current || load === 0) && <span>{share * 100}% of the weight</span>}
              </div>
              <button
                type="button"
                className={done[index] ? 'set-check done' : 'set-check'}
                aria-label={`Warm-up ${index + 1} done`}
                aria-pressed={done[index]}
                disabled={disabled || (index !== pending && index !== last)}
                onClick={() => onCheck(index)}
              >
                {(done[index] || current) && <CheckIcon />}
              </button>
            </div>
          </li>
        )
      })}
    </>
  )
}
