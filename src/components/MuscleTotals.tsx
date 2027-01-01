import { Link } from 'react-router'
import { MUSCLE_IDS, type MuscleId, muscleInfo } from '../data/muscles'
import { formatDecimal } from '../lib/text'
import { type MuscleSets, shareLevel, trainedTargets } from '../rules/muscleSets'
import { BodyFigure } from './BodyFigure'

type Props = {
  totals: MuscleSets[]
  showMissing?: boolean
  /** Indirizzo del dettaglio di un muscolo. */
  linkTo?: (muscle: MuscleId) => string
}

/** Serie svolte per muscolo, con la figura colorata in proporzione. */
export function MuscleTotals({ totals, showMissing = false, linkTo }: Props) {
  const most = totals[0]?.sets ?? 0
  const missing = MUSCLE_IDS.filter((id) => !totals.some(({ muscle }) => muscle === id))
  return (
    <>
      <div className="figure">
        <BodyFigure targets={trainedTargets(totals)} width={270} />
      </div>
      <ul className="muscle-totals">
        {totals.map(({ muscle, sets }) => {
          const content = (
            <>
              <i className={`dot level-${shareLevel(sets, most)}`} />
              <span>{muscleInfo(muscle).name}</span>
              <strong>{formatDecimal(sets)}</strong>
            </>
          )
          return <li key={muscle}>{linkTo ? <Link to={linkTo(muscle)}>{content}</Link> : content}</li>
        })}
      </ul>
      {showMissing && missing.length > 0 && <p className="hint">Non allenati: {missing.map((id) => muscleInfo(id).name.toLowerCase()).join(', ')}.</p>}
      <p className="hint">Il rosso indica i muscoli con più serie. Dove un muscolo lavora a livello medio la serie vale mezza, a livello basso un quarto.</p>
    </>
  )
}
