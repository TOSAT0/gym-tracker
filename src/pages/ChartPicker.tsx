import type { ReactNode } from 'react'
import { Screen } from '../components/Screen'
import { useGoBack } from '../lib/navigation'
import { type Chart, useChart } from '../lib/preferences'

const OPTIONS: { value: Chart; name: string; text: string; preview: ReactNode }[] = [
  {
    value: 'steps',
    name: 'Steps',
    text: 'Reps, split by weight',
    preview: (
      <>
        <rect className="band" x="2" y="2" width="30" height="52" rx="4" />
        <rect className="band" x="58" y="2" width="24" height="52" rx="4" />
        <polyline points="6,44 15,30 26,12" />
        <polyline points="36,44 45,28 54,12" />
        <polyline points="62,46 70,36 78,22" />
      </>
    ),
  },
  {
    value: 'both',
    name: 'Weight and reps',
    text: 'Two panels, same days',
    preview: (
      <>
        <polyline points="4,22 32,22 32,13 58,13 58,4 80,4" />
        {[16, 20, 24, 16, 24, 15, 20].map((height, index) => (
          <rect key={index} className="bar" x={4 + index * 11} y={54 - height} width="7" height={height} rx="2" />
        ))}
      </>
    ),
  },
  {
    value: 'strength',
    name: 'Estimated strength',
    text: 'A single line, from weight and reps',
    preview: (
      <>
        <polyline points="4,50 18,42 32,40 46,28 60,26 80,8" />
        <circle cx="80" cy="8" r="4" />
      </>
    ),
  },
  {
    value: 'volume',
    name: 'Total kilos',
    text: 'How much you lifted overall',
    preview: (
      <>
        <polyline points="4,48 20,26 32,16 42,40 56,8 66,36 80,14" />
        <circle cx="80" cy="14" r="4" />
      </>
    ),
  },
]

export function ChartPicker() {
  const goBack = useGoBack('/history?view=loads')
  const [chart, setChart] = useChart()
  return (
    <Screen title="Trend chart" subtitle="Applies to all exercises" onBack={() => goBack()}>
      <div className="option-cards" role="radiogroup" aria-label="Trend chart">
        {OPTIONS.map(({ value, name, text, preview }) => (
          <label key={value} className="option-card">
            <svg className="trend-preview" viewBox="0 0 84 56" aria-hidden="true">
              {preview}
            </svg>
            <span className="row-text">
              <strong>{name}</strong>
              <span>{text}</span>
            </span>
            <input type="radio" name="chart" checked={chart === value} onChange={() => setChart(value)} />
          </label>
        ))}
      </div>
      <p className="hint">Timed and bodyweight exercises use the most suitable chart if the chosen one cannot be calculated. When an exercise lifts your body weight, strength and kilos include it.</p>
    </Screen>
  )
}
