import { useState } from 'react'
import { count, formatDate, formatDecimal } from '../lib/text'
import { dayOf, type WeightPoint } from '../rules/body'
import { ticks } from './TrendChart'

const WIDTH = 350
const HEIGHT = 190
const LEFT = 44
const RIGHT = 12
const TOP = 12
const BOTTOM = 28

const kg = (value: number) => `${formatDecimal(value)} kg`

/** How much the average has changed since the first weigh-in shown. */
function changeText(first: WeightPoint, point: WeightPoint): string {
  const change = Math.round((point.average - first.average) * 10) / 10
  const since = `on ${formatDate(first.time)}`
  return change === 0 ? `Same as ${since}` : `${kg(Math.abs(change))} ${change < 0 ? 'less' : 'more'} than ${since}`
}

/** Weight over time: the dots are the weigh-ins, the line is the weekly average. Tapping it shows another day. */
export function WeightChart({ points }: { points: WeightPoint[] }) {
  const [chosen, setChosen] = useState<string | null>(null)
  const first = points[0]!
  const last = points.at(-1)!
  const point = points.find(({ day }) => day === chosen) ?? last
  const lines = ticks(points.flatMap(({ kg: value, average }) => [value, average]))
  const low = lines[0]!
  const high = lines.at(-1)!
  const span = last.time - first.time
  const x = ({ time }: WeightPoint) => (span === 0 ? (LEFT + WIDTH - RIGHT) / 2 : LEFT + 8 + ((time - first.time) / span) * (WIDTH - LEFT - RIGHT - 16))
  const y = (value: number) => TOP + ((high - value) / (high - low)) * (HEIGHT - TOP - BOTTOM)
  const today = point.day === dayOf(Date.now())

  function choose(event: React.PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const at = ((event.clientX - box.left) / box.width) * WIDTH
    setChosen(points.reduce((best, candidate) => (Math.abs(x(candidate) - at) < Math.abs(x(best) - at) ? candidate : best)).day)
  }

  return (
    <figure className="trend">
      <figcaption>
        <span>Weekly average</span>
        <strong>{kg(point.average)}</strong>
        <span>
          {today ? 'Today' : formatDate(point.time)} {kg(point.kg)}
          {point !== first && `. ${changeText(first, point)}`}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Weight, ${count(points.length, 'weigh-in', 'weigh-ins')}: from ${formatDate(first.time)}, ${kg(first.average)}, to ${formatDate(last.time)}, ${kg(last.average)}`} onPointerDown={choose} onPointerMove={choose}>
        {lines.map((value) => (
          <g key={value}>
            <line className="grid" x1={LEFT} x2={WIDTH - RIGHT} y1={y(value)} y2={y(value)} />
            <text x={LEFT - 8} y={y(value) + 4} textAnchor="end">
              {formatDecimal(value)}
            </text>
          </g>
        ))}
        <line className="cursor" x1={x(point)} x2={x(point)} y1={TOP} y2={HEIGHT - BOTTOM} />
        {points.map((each) => (
          <circle key={each.day} className="raw" cx={x(each)} cy={y(each.kg)} r="3" />
        ))}
        <polyline points={points.map((each) => `${x(each)},${y(each.average)}`).join(' ')} />
        <circle className="selected" cx={x(point)} cy={y(point.average)} r="6" />
        <text x={span === 0 ? x(first) : LEFT} y={HEIGHT - 6} textAnchor={span === 0 ? 'middle' : 'start'}>
          {formatDate(first.time)}
        </text>
        {span > 0 && (
          <text x={WIDTH - RIGHT} y={HEIGHT - 6} textAnchor="end">
            {formatDate(last.time)}
          </text>
        )}
      </svg>
    </figure>
  )
}
