import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { MUSCLE_IDS, type MuscleId, muscleInfo } from '../data/muscles'
import { formatDecimal } from '../lib/text'
import { goalLevel, type Goals } from '../rules/goals'
import { type MuscleSets, shade } from '../rules/muscleSets'
import { BodyMap } from './BodyFigure'
import { GoalLegend, levelColor } from './GoalLegend'
import { HALF_SETS } from './MuscleTotals'

type Props = {
  totals: MuscleSets[]
  /** Path of a muscle's details. */
  linkTo: (muscle: MuscleId) => string
}

/** Weekly sets of each muscle compared with its goal. */
export function GoalOverview({ totals, linkTo, goals, average }: Props & { goals: Goals; average: boolean }) {
  const rows = totals.map(({ muscle, sets }) => ({
    muscle,
    color: levelColor(goalLevel(sets, goals[muscle])),
    value: (
      <>
        {formatDecimal(sets)}
        <small>/{goals[muscle]}</small>
      </>
    ),
  }))
  const reached = totals.filter(({ muscle, sets }) => sets >= goals[muscle]).length
  return (
    <section className="group">
      <h2>{average ? 'Sets a week, on average' : 'Sets in the last 7 days'}</h2>
      <p className="hint">
        Goal reached by {reached} muscles out of {MUSCLE_IDS.length}.
      </p>
      <Overview rows={rows} linkTo={linkTo} label="Muscles coloured by goal">
        <GoalLegend />
      </Overview>
    </section>
  )
}

/** How the sets are split between muscles. */
export function ShareOverview({ totals, linkTo }: Props) {
  const all = totals.reduce((sum, { sets }) => sum + sets, 0)
  const most = totals[0]?.sets ?? 0
  const rows = totals.map(({ muscle, sets }) => ({ muscle, color: shade(sets, most), value: `${Math.max(1, Math.round((100 * sets) / all))}%` }))
  return (
    <section className="group">
      <h2>Where your sets went</h2>
      <p className="hint">Share of each muscle out of the period’s total.</p>
      <Overview rows={rows} linkTo={linkTo} label="Muscles are lighter where there are more sets">
        <div className="scale">
          <span>Less</span>
          <i style={{ background: `linear-gradient(90deg, ${[0, 1, 2].map((step) => shade(step, 2)).join(', ')})` }} />
          <span>More</span>
        </div>
      </Overview>
    </section>
  )
}

type OverviewProps = {
  rows: { muscle: MuscleId; color: string; value: ReactNode }[]
  linkTo: (muscle: MuscleId) => string
  label: string
  children: ReactNode
}

function Overview({ rows, linkTo, label, children }: OverviewProps) {
  const missing = MUSCLE_IDS.filter((id) => !rows.some(({ muscle }) => muscle === id))
  return (
    <>
      <div className="figure">
        <BodyMap label={label} muscles={rows} width={270} />
        {children}
      </div>
      <ul className="muscle-totals">
        {rows.map(({ muscle, color, value }) => (
          <li key={muscle}>
            <Link to={linkTo(muscle)}>
              <i className="dot" style={{ background: color }} />
              <span>{muscleInfo(muscle).name}</span>
              <strong>{value}</strong>
            </Link>
          </li>
        ))}
      </ul>
      {missing.length > 0 && <p className="hint">Not trained: {missing.map((id) => muscleInfo(id).name.toLowerCase()).join(', ')}.</p>}
      <p className="hint">{HALF_SETS}</p>
    </>
  )
}
