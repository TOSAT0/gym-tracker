import { useSearchParams } from 'react-router'
import { PERIODS, type Period } from '../rules/periods'
import { Choice } from './Choice'

const LABELS: Record<Period, string> = { 7: '7 days', 30: '30 days', 90: '3 months', 365: '1 year' }

/** Chosen period, kept in the address so it is still there when coming back. */
export function usePeriod(options: readonly Period[] = PERIODS, initial: Period = 7) {
  const [params, setParams] = useSearchParams()
  const period = options.find((value) => String(value) === params.get('days')) ?? initial
  function change(next: Period) {
    setParams(
      (current) => {
        current.set('days', String(next))
        return current
      },
      { replace: true },
    )
  }
  return [period, change] as const
}

export function PeriodChoice({ value, options = PERIODS, onChange }: { value: Period; options?: readonly Period[]; onChange: (period: Period) => void }) {
  return (
    <div className="periods">
      <Choice variant="chips" label="Period" options={options.map((period) => ({ value: String(period), label: LABELS[period] }))} value={String(value)} onChange={(period) => onChange(Number(period) as Period)} />
    </div>
  )
}
