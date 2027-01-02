import { type PointerEvent, useState } from 'react'
import { formatDate, formatDecimal, LOCALE } from '../lib/text'
import { goalLevel } from '../rules/goals'
import type { Bar, Period } from '../rules/periods'
import { GoalLegend, levelColor } from './GoalLegend'
import { ticks } from './TrendChart'

const WIDTH = 350
const LEFT = 34
const RIGHT = 342
const BASE = 136

function nameOf(start: number, period: Period, last: boolean): string {
  if (period === 7) return last ? 'Today' : formatDate(start)
  if (period === 365) return last ? 'This month' : new Date(start).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' })
  return last ? 'This week' : `Week of ${formatDate(start)}`
}

/** Sets of one muscle over time. Tapping a column shows its value. */
export function MuscleBars({ bars, period, goal }: { bars: Bar[]; period: Period; goal: number | null }) {
  const [chosen, setChosen] = useState<number | null>(null)
  const selected = Math.min(chosen ?? bars.length - 1, bars.length - 1)
  const lines = ticks([0, goal ?? 0, ...bars.map(({ sets }) => sets)])
  const high = lines.at(-1)!
  const slot = (RIGHT - LEFT) / bars.length
  const width = Math.min(20, slot * 0.65)
  const y = (value: number) => BASE - (value / high) * 116
  const bar = bars[selected]!

  function choose(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const at = ((event.clientX - box.left) / box.width) * WIDTH
    setChosen(Math.max(0, Math.min(bars.length - 1, Math.floor((at - LEFT) / slot))))
  }

  return (
    <figure className="trend">
      <figcaption>
        <span>{nameOf(bar.start, period, selected === bars.length - 1)}</span>
        <strong>{formatDecimal(bar.sets)} {bar.sets === 1 ? 'set' : 'sets'}</strong>
      </figcaption>
      <svg viewBox={`0 0 ${WIDTH} 164`} role="img" aria-label={bars.map(({ start, sets }, i) => `${nameOf(start, period, i === bars.length - 1)} ${formatDecimal(sets)}`).join(', ')} onPointerDown={choose} onPointerMove={choose}>
        {lines.map((value) => (
          <g key={value}>
            <line className="grid" x1={LEFT} x2={RIGHT} y1={y(value)} y2={y(value)} />
            <text x={LEFT - 8} y={y(value) + 4} textAnchor="end">
              {formatDecimal(value)}
            </text>
          </g>
        ))}
        {bars.map(({ start, sets }, index) => {
          if (sets === 0) return null
          const radius = Math.min(4, BASE - y(sets))
          return (
            <path
              key={start}
              className={`bar${index === selected ? ' reached' : ''}${goal === null ? '' : ' by-goal'}`}
              style={goal === null ? undefined : { fill: levelColor(goalLevel(sets, goal)) }}
              d={`M${LEFT + slot * (index + 0.5) - width / 2} ${BASE}V${y(sets) + radius}q0 ${-radius} ${radius} ${-radius}h${width - 2 * radius}q${radius} 0 ${radius} ${radius}V${BASE}z`}
            />
          )
        })}
        {goal !== null && <line className="goal-line" x1={LEFT} x2={RIGHT} y1={y(goal)} y2={y(goal)} />}
        <text x={LEFT} y={158}>
          {period === 365 ? nameOf(bars[0]!.start, period, false) : formatDate(bars[0]!.start)}
        </text>
        <text x={RIGHT} y={158} textAnchor="end">
          {nameOf(bars.at(-1)!.start, period, true).toLowerCase()}
        </text>
      </svg>
      {goal !== null && (
        <>
          <p className="goal-note">
            <i />
            Goal: {goal} sets {period === 365 ? 'a month' : 'a week'}
          </p>
          <GoalLegend />
        </>
      )}
    </figure>
  )
}
