import { formatDecimal } from '../lib/text'
import { bodyMassIndex, waistToHeight } from '../rules/body'

type Props = { weight: number; height: number; waist: number | null }

/** Indices derived from weight, height and waist, with their reference range. */
export function Indices({ weight, height, waist }: Props) {
  return (
    <>
      <Index
        name="BMI"
        value={bodyMassIndex(weight, height)}
        scale={[16, 34]}
        reference={[18.5, 25]}
        marks={[18.5, 25, 30]}
        text="Weight divided by height squared. The reference range is 18.5 to 24.9. It does not tell muscle from fat: in people who train it can be high even without excess fat."
      />
      {waist !== null && (
        <Index
          name="Waist to height"
          value={waistToHeight(waist, height)}
          scale={[0.3, 0.7]}
          reference={[0.4, 0.5]}
          marks={[0.4, 0.5, 0.6]}
          text="Waist divided by height. The reference range is 0.4 to 0.49. It also holds for very muscular people."
        />
      )}
      <p className="hint">These are general guidelines for adults, not a medical assessment.</p>
    </>
  )
}

type IndexProps = { name: string; value: number; scale: [number, number]; reference: [number, number]; marks: number[]; text: string }

function Index({ name, value, scale: [low, high], reference, marks, text }: IndexProps) {
  const at = (point: number) => Math.min(100, Math.max(0, (100 * (point - low)) / (high - low)))
  return (
    <div className="index">
      <div className="index-head">
        <span>{name}</span>
        <strong>{formatDecimal(value)}</strong>
      </div>
      <div className="gauge" aria-hidden="true">
        <i style={{ left: `${at(reference[0])}%`, right: `${100 - at(reference[1])}%` }} />
        <b style={{ left: `${at(value)}%` }} />
      </div>
      <div className="gauge-text" aria-hidden="true">
        {marks.map((mark) => (
          <span key={mark} style={{ left: `${at(mark)}%` }}>
            {formatDecimal(mark)}
          </span>
        ))}
      </div>
      <p>{text}</p>
    </div>
  )
}
