import { muscleInfo } from '../data/muscles'
import { formatDecimal } from '../lib/text'
import { type MuscleSets, shareLevel, trainedTargets } from '../rules/muscleSets'
import { BodyFigure } from './BodyFigure'

/** Sets of a workout by muscle, with the figure coloured in proportion. */
export function MuscleTotals({ totals }: { totals: MuscleSets[] }) {
  const most = totals[0]?.sets ?? 0
  return (
    <>
      <div className="figure">
        <BodyFigure targets={trainedTargets(totals)} width={270} />
      </div>
      <ul className="muscle-totals">
        {totals.map(({ muscle, sets }) => (
          <li key={muscle}>
            <i className={`dot level-${shareLevel(sets, most)}`} />
            <span>{muscleInfo(muscle).name}</span>
            <strong>{formatDecimal(sets)}</strong>
          </li>
        ))}
      </ul>
      <p className="hint">Red marks the muscles with the most sets. {HALF_SETS}</p>
    </>
  )
}

export const HALF_SETS = 'Where a muscle works at a medium level a set counts as half, at a low level as a quarter.'
