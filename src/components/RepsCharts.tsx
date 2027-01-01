import { type PointerEvent, type ReactNode, useState } from 'react'
import { formatDate, formatDecimal } from '../lib/text'
import { groupByLoad, type RepsPoint } from '../rules/trend'
import { ticks } from './TrendChart'

const WIDTH = 350
const LEFT = 38
const RIGHT = 342

type Props = { points: RepsPoint[] }

const kg = (load: number) => `${formatDecimal(load)} kg`

const slot = (points: RepsPoint[]) => (RIGHT - LEFT) / points.length

const centre = (points: RepsPoint[], index: number) => LEFT + slot(points) * (index + 0.5)

function useSelected(points: RepsPoint[]) {
  const [chosen, setChosen] = useState<number | null>(null)
  const selected = Math.min(chosen ?? points.length - 1, points.length - 1)
  function choose(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const at = ((event.clientX - box.left) / box.width) * WIDTH
    setChosen(Math.max(0, Math.min(points.length - 1, Math.floor((at - LEFT) / slot(points)))))
  }
  return { selected, choose }
}

type PlotProps = { label: string; height: number; points: RepsPoint[]; choose: (event: PointerEvent<SVGSVGElement>) => void; children: ReactNode }

function Plot({ label, height, points, choose, children }: PlotProps) {
  return (
    <svg viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={label} onPointerDown={choose} onPointerMove={choose}>
      {children}
      <text x={LEFT} y={height - 6}>
        {formatDate(points[0]!.date)}
      </text>
      {points.length > 1 && (
        <text x={RIGHT} y={height - 6} textAnchor="end">
          {formatDate(points.at(-1)!.date)}
        </text>
      )}
    </svg>
  )
}

function Grid({ values, y, hideNear }: { values: number[]; y: (value: number) => number; hideNear?: number }) {
  return values.map((value) => (
    <g key={value}>
      <line className="grid" x1={LEFT} x2={RIGHT} y1={y(value)} y2={y(value)} />
      {(hideNear === undefined || Math.abs(y(value) - y(hideNear)) > 12) && (
        <text x={LEFT - 8} y={y(value) + 4} textAnchor="end">
          {formatDecimal(value)}
        </text>
      )}
    </g>
  ))
}

/** L'obiettivo cambia se cambiano le serie, quindi ogni carico ha il suo. */
function Goals({ points, y }: { points: RepsPoint[]; y: (value: number) => number }) {
  const last = points.at(-1)!.goal
  return (
    <>
      {groupByLoad(points).map(({ start, points: group }) => {
        const goal = group.at(-1)!.goal
        return <line key={start} className="goal" x1={LEFT + slot(points) * start} x2={LEFT + slot(points) * (start + group.length)} y1={y(goal)} y2={y(goal)} />
      })}
      <text className="goal-text" x={LEFT - 8} y={y(last) + 4} textAnchor="end">
        {last}
      </text>
    </>
  )
}

const repsText = ({ reps, load, mixed }: RepsPoint) => `${reps.join(', ')}${load > 0 && !mixed ? ` x ${kg(load)}` : ' rip.'}`

const describe = (points: RepsPoint[]) => points.map((point) => `${formatDate(point.date)} ${repsText(point)}`).join('; ')

const progress = ({ total, goal, reached }: RepsPoint) => (reached ? 'Obiettivo raggiunto in tutte le serie' : `${total} ripetizioni, obiettivo ${goal}`)

/** Ripetizioni totali divise per carico: salgono fino all'obiettivo e ripartono quando il carico aumenta. */
export function StepsChart({ points }: Props) {
  const { selected, choose } = useSelected(points)
  const point = points[selected]!
  const lines = ticks(points.flatMap(({ total, goal }) => [total, goal])).filter(Number.isInteger)
  const low = Math.min(lines[0]!, ...points.map(({ total }) => total))
  const high = Math.max(lines.at(-1)!, ...points.map(({ total, goal }) => Math.max(total, goal)))
  const y = (value: number) => 42 + ((high - value) / Math.max(1, high - low)) * 144
  return (
    <figure className="trend">
      <figcaption>
        <span>{formatDate(point.date)}</span>
        <strong>{repsText(point)}</strong>
        <span>{progress(point)}</span>
      </figcaption>
      <Plot label={`Ripetizioni per carico: ${describe(points)}`} height={222} {...{ points, choose }}>
        {groupByLoad(points).map(({ load, start, points: group }, index) => {
          const width = slot(points) * group.length
          const x = LEFT + slot(points) * start
          return (
            <g key={start}>
              {index % 2 === 0 && <rect className="band" x={x} y={4} width={width} height={194} rx={6} />}
              {load > 0 && width > 44 && (
                <text className="load" x={x + width / 2} y={23} textAnchor="middle">
                  {kg(load)}
                </text>
              )}
            </g>
          )
        })}
        <Grid values={lines} y={y} hideNear={points.at(-1)!.goal} />
        <Goals {...{ points, y }} />
        <line className="cursor" x1={centre(points, selected)} x2={centre(points, selected)} y1={32} y2={198} />
        {groupByLoad(points).map(({ start, points: group }) => (
          <polyline key={start} points={group.map(({ total }, i) => `${centre(points, start + i)},${y(total)}`).join(' ')} />
        ))}
        {points.map(({ key, total, reached }, index) => (
          <circle key={key} className={reached ? 'reached' : undefined} cx={centre(points, index)} cy={y(total)} r={index === selected ? 7 : 5} />
        ))}
      </Plot>
    </figure>
  )
}

/** Una linea per ogni carico usato, se sono pochi e ben distanti. */
function loadLines(points: RepsPoint[]): number[] {
  const used = [...new Set(points.map(({ load }) => load))].toSorted((a, b) => a - b)
  const range = used.at(-1)! - used[0]!
  const apart = used.every((load, i) => i === 0 || (load - used[i - 1]!) / range > 0.15)
  return used.length > 1 && apart ? used : ticks(used)
}

/** Carico e ripetizioni in due riquadri, con gli stessi allenamenti uno sotto l'altro. */
export function LoadAndRepsCharts({ points }: Props) {
  const { selected, choose } = useSelected(points)
  const point = points[selected]!
  const date = formatDate(point.date)
  const loads = loadLines(points)
  const loadY = (value: number) => 12 + ((loads.at(-1)! - value) / (loads.at(-1)! - loads[0]!)) * 84
  const high = Math.max(...points.map(({ total, goal }) => Math.max(total, goal)))
  const base = 128
  const repsY = (value: number) => base - (value / high) * 112
  const width = Math.min(18, slot(points) - 2)
  const radius = Math.min(4, width / 2)
  return (
    <>
      {points.some(({ load }) => load > 0) && (
        <figure className="trend">
          <figcaption>
            <span>Peso, {date}</span>
            <strong>{kg(point.load)}</strong>
          </figcaption>
          <Plot label={`Peso: ${points.map(({ load }) => kg(load)).join(', ')}`} height={124} {...{ points, choose }}>
            <Grid values={loads} y={loadY} />
            <line className="cursor" x1={centre(points, selected)} x2={centre(points, selected)} y1={8} y2={100} />
            <polyline
              points={groupByLoad(points)
                .map(({ load, start, points: group }) => `${LEFT + slot(points) * start},${loadY(load)} ${LEFT + slot(points) * (start + group.length)},${loadY(load)}`)
                .join(' ')}
            />
          </Plot>
        </figure>
      )}
      <figure className="trend">
        <figcaption>
          <span>Ripetizioni, {date}</span>
          <strong>{point.reps.join(', ')}</strong>
          <span>{progress(point)}</span>
        </figcaption>
        <Plot label={`Ripetizioni: ${describe(points)}`} height={156} {...{ points, choose }}>
          <Grid values={[0, Math.round(points.at(-1)!.goal / 2)]} y={repsY} />
          <Goals {...{ points, y: repsY }} />
          <line className="cursor" x1={centre(points, selected)} x2={centre(points, selected)} y1={8} y2={base} />
          {points.map(({ key, total, reached }, index) => (
            <path
              key={key}
              className={reached ? 'bar reached' : 'bar'}
              d={`M${centre(points, index) - width / 2} ${base}V${repsY(total) + radius}q0 ${-radius} ${radius} ${-radius}h${width - 2 * radius}q${radius} 0 ${radius} ${radius}V${base}z`}
            />
          ))}
        </Plot>
      </figure>
    </>
  )
}
