import { Screen } from '../components/Screen'
import { NumberStepper } from '../components/Stepper'
import { db, remove, save } from '../data/db'
import type { MeasureId } from '../data/types'
import { useGoBack } from '../lib/navigation'
import { useList } from '../lib/useData'
import { measured, MEASURE_RANGE, nextHeight, nextWaist } from '../rules/body'

const write = (id: MeasureId, cm: number) => void save(db.measures, { id, cm })

/** Height and waist, the last measurement of each. */
export function Measures() {
  const goBack = useGoBack('/body')
  const measures = useList(db.measures)
  if (!measures) return null
  const height = measured(measures, 'height')
  const waist = measured(measures, 'waist')

  return (
    <Screen title="Height and waist" onBack={() => goBack()}>
      <section className="group">
        <div className="rest-line">
          <span>
            Height
            <small>cm</small>
          </span>
          <NumberStepper label="Height" {...MEASURE_RANGE.height} next={nextHeight} value={height ?? 0} onChange={(cm) => write('height', cm)} />
        </div>
        <div className="rest-line">
          <span>
            Waist
            <small>cm, optional, at the navel</small>
          </span>
          <NumberStepper label="Waist" {...MEASURE_RANGE.waist} next={nextWaist} value={waist ?? 0} onChange={(cm) => write('waist', cm)} />
        </div>
        {waist !== null && (
          <button type="button" className="text-button" onClick={() => void remove(db.measures, 'waist')}>
            Remove the waist
          </button>
        )}
      </section>
      <p className="hint">Height is used for the BMI, waist for the waist to height ratio. You find them in Body.</p>
    </Screen>
  )
}
