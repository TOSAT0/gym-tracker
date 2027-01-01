import { Link } from 'react-router'
import { type MuscleId, muscleInfo } from '../data/muscles'
import type { MuscleTarget } from '../data/types'
import { muscleLines } from '../lib/labels'
import { byActivation, byLevel, LEVEL_NAMES, LEVELS, makeTarget, topLevel } from '../rules/activation'
import { BodyFigure } from './BodyFigure'
import { NextIcon, PlusIcon } from './icons'
import { LevelPicker } from './LevelPicker'

export function MuscleFigure({ muscles, width }: { muscles: MuscleTarget[]; width: number }) {
  return (
    <div className="figure">
      <BodyFigure targets={muscles} width={width} />
      <div className="legend">
        {LEVELS.toReversed().map((level) => (
          <span key={level}>
            <i className={`dot level-${level}`} />
            {LEVEL_NAMES[level]}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Muscoli coinvolti, in sola lettura. */
export function MuscleSummary({ muscles, width = 270 }: { muscles: MuscleTarget[]; width?: number }) {
  if (muscles.length === 0) return <p className="hint">Nessun muscolo indicato. Li aggiungi da Modifica.</p>
  return (
    <>
      <MuscleFigure muscles={muscles} width={width} />
      <ul className="rows">
        {muscles.flatMap(muscleLines).toSorted(byLevel(({ level }) => level)).map(({ key, name, level }) => (
          <li key={key} className="muscle-line">
            <i className={`dot level-${level}`} />
            <strong>{name}</strong>
            <span>{LEVEL_NAMES[level]}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

type LevelsProps = {
  muscles: MuscleTarget[]
  onChange: (muscles: MuscleTarget[]) => void
  /** Indirizzo delle schermate per aggiungere un muscolo o scegliere i fasci. */
  base: string
}

export function MuscleLevels({ muscles, onChange, base }: LevelsProps) {
  const replace = (next: MuscleTarget) => onChange(muscles.map((target) => (target.muscle === next.muscle ? next : target)))
  const drop = (muscle: MuscleId) => onChange(muscles.filter((target) => target.muscle !== muscle))
  return (
    <div className="group">
      <MuscleFigure muscles={muscles} width={240} />
      <ul className="rows">
        {muscles.map((target) => {
          const { name, heads } = muscleInfo(target.muscle)
          const uniform = typeof target.level === 'string'
          return (
            <li key={target.muscle} className="muscle-edit">
              <div>
                <strong>{name}</strong>
                <button type="button" className="text-button" aria-label={`Togli ${name}`} onClick={() => drop(target.muscle)}>
                  Togli
                </button>
              </div>
              <LevelPicker label={`Attivazione di ${name}`} value={typeof target.level === 'string' ? target.level : null} onChange={(level) => replace(makeTarget(target.muscle, level))} />
              {heads && (
                <Link className="heads-link" to={`${base}/${target.muscle}`}>
                  <span>
                    {uniform
                      ? 'Tutti i fasci'
                      : muscleLines(target).map((line) => (
                          <span key={line.key} className="muscle-label">
                            <i className={`dot level-${line.level}`} role="img" aria-label={LEVEL_NAMES[line.level]} />
                            <span className="heads">{line.name.slice(name.length + 2)}</span>
                          </span>
                        ))}
                  </span>
                  <NextIcon />
                </Link>
              )}
            </li>
          )
        })}
      </ul>
      <Link className="button button-secondary" to={`${base}/aggiungi`}>
        <PlusIcon />
        Aggiungi un muscolo
      </Link>
    </div>
  )
}

export function MusclesCard({ muscles, to }: { muscles: MuscleTarget[]; to: string }) {
  return (
    <Link className="muscles-card" to={to}>
      <BodyFigure targets={muscles} width={104} />
      <span className="row-text">
        <strong>Muscoli</strong>
        {muscles.length === 0 && <span>Ancora da scegliere</span>}
        {byActivation(muscles).map((target) => (
          <span key={target.muscle} className="muscle-label">
            <i className={`dot level-${topLevel(target)}`} />
            {muscleInfo(target.muscle).name}
          </span>
        ))}
      </span>
      <strong className="change">{muscles.length === 0 ? 'Scegli' : 'Cambia'}</strong>
    </Link>
  )
}
