import type { PlanItem } from '../data/types'
import { targetSummary } from '../lib/plans'

export function SetsSummary({ item }: { item: PlanItem }) {
  return (
    <span className="sets-summary">
      <strong>{item.sets.length} serie</strong>
      <span>{targetSummary(item)}</span>
    </span>
  )
}
