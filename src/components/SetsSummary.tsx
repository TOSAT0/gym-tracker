import { count } from '../lib/text'
import type { PlanItem } from '../data/types'
import { targetSummary } from '../lib/plans'

export function SetsSummary({ item }: { item: PlanItem }) {
  return (
    <span className="sets-summary">
      <strong>{count(item.sets.length, 'set', 'sets')}</strong>
      <span>{targetSummary(item)}</span>
    </span>
  )
}
