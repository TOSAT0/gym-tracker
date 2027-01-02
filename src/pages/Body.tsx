import { useState } from 'react'
import { Link } from 'react-router'
import { db, remove, save } from '../data/db'
import { formatDate, formatDecimal } from '../lib/text'
import { useList } from '../lib/useData'
import { dayOf, measured, MEASURE_RANGE, nextHeight, nextWeight, timeOf, WEIGHT_RANGE, weightPoints } from '../rules/body'
import { DAY, type Period } from '../rules/periods'
import { Button } from '../components/Button'
import { NextIcon } from '../components/icons'
import { Indices } from '../components/Indices'
import { PeriodChoice, usePeriod } from '../components/PeriodChoice'
import { Screen } from '../components/Screen'
import { Sheet } from '../components/Sheet'
import { NumberStepper } from '../components/Stepper'
import { WeightChart } from '../components/WeightChart'

const PERIODS: Period[] = [30, 90, 365]

const inRange = (value: number, { min, max }: { min: number; max: number }) => value >= min && value <= max

const saveWeight = (day: string, kg: number) => save(db.weighings, { id: day, kg: Math.round(kg * 10) / 10 })

/** Weight over time, measurements and indices. */
export function Body() {
  return (
    <Screen title="Body">
      <Content />
    </Screen>
  )
}

function Content() {
  const weighings = useList(db.weighings)
  const measures = useList(db.measures)
  const [period, setPeriod] = usePeriod(PERIODS, 90)
  const [editing, setEditing] = useState<string | null>(null)
  if (!weighings || !measures) return null
  const height = measured(measures, 'height')
  const waist = measured(measures, 'waist')
  const all = weightPoints(weighings)
  const last = all.at(-1)
  if (!last) return <FirstWeight height={height ?? 0} />
  const today = dayOf(Date.now())
  const shown = all.filter(({ time }) => time > Date.now() - period * DAY)
  const open = all.find(({ day }) => day === editing)
  const before = all.findLast(({ day }) => day < (editing ?? today))

  return (
    <>
      <PeriodChoice value={period} options={PERIODS} onChange={setPeriod} />
      {shown.length > 0 ? <WeightChart key={period} points={shown} /> : <p className="hint">No weigh-ins in this period. The last one is from {formatDate(last.time)}.</p>}
      <Button onClick={() => setEditing(today)}>{last.day === today ? 'Change today’s weight' : 'Enter today’s weight'}</Button>
      <section className="group">
        <h2>Measurements and indices</h2>
        <Link className="row" to="/body/measures">
          <span className="row-text">
            <strong>Height and waist</strong>
            <span>{[height === null ? 'Enter your height to see the indices' : `Height ${formatDecimal(height)} cm`, waist !== null && `waist ${formatDecimal(waist)} cm`].filter(Boolean).join(', ')}</span>
          </span>
          <NextIcon />
        </Link>
        {height !== null && <Indices weight={last.average} {...{ height, waist }} />}
      </section>
      {shown.length > 0 && (
        <section className="group">
          <h2>Weigh-ins</h2>
          <ul className="rows">
            {shown.toReversed().map(({ day, time, kg }) => (
              <li key={day}>
                <button type="button" className="row" onClick={() => setEditing(day)}>
                  <span className="row-text">
                    <strong>{day === today ? 'Today' : formatDate(time)}</strong>
                  </span>
                  <span className="best">{formatDecimal(kg)} kg</span>
                  <NextIcon />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {editing && (
        <WeightSheet
          key={editing}
          title={editing === today ? 'Today’s weight' : `Weight on ${formatDate(timeOf(editing))}`}
          start={open?.kg ?? last.kg}
          before={before?.kg}
          onSave={(kg) => void saveWeight(editing, kg)}
          onRemove={open && (() => void remove(db.weighings, editing))}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}

function FirstWeight({ height: savedHeight }: { height: number }) {
  const [kg, setKg] = useState(0)
  const [height, setHeight] = useState(savedHeight)
  const valid = inRange(kg, WEIGHT_RANGE) && (height === 0 || inRange(height, MEASURE_RANGE.height))

  async function start() {
    if (height > 0) await save(db.measures, { id: 'height', cm: height })
    await saveWeight(dayOf(Date.now()), kg)
  }

  return (
    <>
      <section className="group">
        <h2>Your weight over time</h2>
        <p className="hint">It also counts in bodyweight exercises. In the online copy it is protected by your password.</p>
        <div className="rest-line">
          <span>Weight</span>
          <NumberStepper label="Weight" min={0} max={WEIGHT_RANGE.max} next={nextWeight} value={kg} onChange={setKg} />
        </div>
        <div className="rest-line">
          <span>Height</span>
          <NumberStepper label="Height" min={0} max={MEASURE_RANGE.height.max} next={nextHeight} value={height} onChange={setHeight} />
        </div>
        <p className="hint">In kg and cm. You enter your height only once.</p>
      </section>
      <Button disabled={!valid} onClick={() => void start()}>
        Save
      </Button>
    </>
  )
}

type SheetProps = {
  title: string
  start: number
  /** Previous weigh-in, if any. */
  before?: number
  onSave: (kg: number) => void
  onRemove?: () => void
  onClose: () => void
}

function WeightSheet({ title, start, before, onSave, onRemove, onClose }: SheetProps) {
  const [kg, setKg] = useState(start)
  return (
    <Sheet label={title} onClose={onClose}>
      <h2>{title}</h2>
      <div className="big-value">
        <NumberStepper label="Weight" {...WEIGHT_RANGE} next={nextWeight} value={kg} onChange={setKg} />
        <span>kg{before !== undefined && `, last time ${formatDecimal(before)}`}</span>
      </div>
      <p>It is best to weigh yourself at the same time of day, for example in the morning.</p>
      <Button
        onClick={() => {
          onSave(kg)
          onClose()
        }}
      >
        Save
      </Button>
      {onRemove && (
        <Button
          variant="secondary"
          onClick={() => {
            onRemove()
            onClose()
          }}
        >
          Delete this weigh-in
        </Button>
      )}
      <button type="button" className="text-button" onClick={onClose}>
        Cancel
      </button>
    </Sheet>
  )
}
