import { useState } from 'react'

export type TrendPoint = { key: string; value: number; date: string; text: string }

type Props = {
  points: TrendPoint[]
  label: string
  format: (value: number) => string
  /** Spiega il valore, quando il nome non basta. */
  note?: string
}

const WIDTH = 350
const HEIGHT = 190
const LEFT = 44
const RIGHT = 12
const TOP = 12
const BOTTOM = 28

const STEPS = [1, 2, 2.5, 5, 10, 15, 20, 25, 30, 50, 60, 100, 120, 200, 300, 500, 600, 1000, 2000, 5000]

/** Linee orizzontali a valori tondi che contengono tutti i punti. */
export function ticks(values: number[]): number[] {
  const low = Math.min(...values)
  const high = Math.max(...values)
  const step = STEPS.find((candidate) => Math.ceil(high / candidate) - Math.floor(low / candidate) <= 4) ?? Math.ceil((high - low) / 3)
  const first = Math.max(0, Math.floor(low / step) - (low === high ? 1 : 0))
  const last = Math.ceil(high / step) + (low === high ? 1 : 0)
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * step)
}

/** Andamento nel tempo. Toccando il grafico si legge il valore di un allenamento. */
export function TrendChart({ points, label, format, note }: Props) {
  const [chosen, setChosen] = useState<number | null>(null)
  const selected = Math.min(chosen ?? points.length - 1, points.length - 1)
  const lines = ticks(points.map(({ value }) => value))
  const low = lines[0]!
  const high = lines.at(-1)!
  const gap = (WIDTH - LEFT - RIGHT - 16) / Math.max(1, points.length - 1)
  const x = (index: number) => (points.length === 1 ? (LEFT + WIDTH - RIGHT) / 2 : LEFT + 8 + index * gap)
  const y = (value: number) => TOP + ((high - value) / (high - low)) * (HEIGHT - TOP - BOTTOM)
  const point = points[selected]!

  function choose(event: React.PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const at = ((event.clientX - box.left) / box.width) * WIDTH
    setChosen(Math.max(0, Math.min(points.length - 1, Math.round((at - x(0)) / gap))))
  }

  return (
    <figure className="trend">
      <figcaption>
        <span>{label}</span>
        <strong>{format(point.value)}</strong>
        <span>
          {point.date}: {point.text}
        </span>
        {note && <span>{note}</span>}
      </figcaption>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`${label}: ${points.map(({ date, value }) => `${date} ${format(value)}`).join(', ')}`} onPointerDown={choose} onPointerMove={choose}>
        {lines.map((value) => (
          <g key={value}>
            <line className="grid" x1={LEFT} x2={WIDTH - RIGHT} y1={y(value)} y2={y(value)} />
            <text x={LEFT - 8} y={y(value) + 4} textAnchor="end">
              {format(value).replace(/ .*/, '')}
            </text>
          </g>
        ))}
        <line className="cursor" x1={x(selected)} x2={x(selected)} y1={TOP} y2={HEIGHT - BOTTOM} />
        <polyline points={points.map(({ value }, index) => `${x(index)},${y(value)}`).join(' ')} />
        {points.map(({ key, value }, index) => (
          <circle key={key} className={index === selected ? 'selected' : undefined} cx={x(index)} cy={y(value)} r={index === selected ? 6 : 4} />
        ))}
        <text x={points.length === 1 ? x(0) : LEFT} y={HEIGHT - 6} textAnchor={points.length === 1 ? 'middle' : 'start'}>
          {points[0]!.date}
        </text>
        {points.length > 1 && (
          <text x={WIDTH - RIGHT} y={HEIGHT - 6} textAnchor="end">
            {points.at(-1)!.date}
          </text>
        )}
      </svg>
    </figure>
  )
}
