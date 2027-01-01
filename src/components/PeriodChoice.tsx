import { useSearchParams } from 'react-router'
import { PERIODS, type Period } from '../rules/periods'
import { Choice } from './Choice'

const LABELS: Record<Period, string> = { 7: '7 giorni', 30: '30 giorni', 90: '3 mesi', 365: '1 anno' }

/** Periodo scelto, tenuto nell'indirizzo per ritrovarlo tornando indietro. */
export function usePeriod() {
  const [params, setParams] = useSearchParams()
  const period = PERIODS.find((value) => String(value) === params.get('giorni')) ?? 7
  function change(next: Period) {
    setParams(
      (current) => {
        current.set('giorni', String(next))
        return current
      },
      { replace: true },
    )
  }
  return [period, change] as const
}

export function PeriodChoice({ value, onChange }: { value: Period; onChange: (period: Period) => void }) {
  return (
    <div className="periods">
      <Choice variant="chips" label="Periodo" options={PERIODS.map((period) => ({ value: String(period), label: LABELS[period] }))} value={String(value)} onChange={(period) => onChange(Number(period) as Period)} />
    </div>
  )
}
