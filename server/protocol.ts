export const KINDS = ['machines', 'exercises', 'plans', 'workouts'] as const

export type Kind = (typeof KINDS)[number]

export type RemoteRecord = { kind: Kind; data: { id: string; updatedAt: number } }

/** Record cambiati dopo il numero indicato, in ordine. "oldest" e "newest" sono le versioni del database dei telefoni che li hanno inviati, null se non c'è ancora niente. */
export type Page = {
  records: RemoteRecord[]
  cursor: number
  more: boolean
  oldest: number | null
  newest: number | null
}

export const MIN_PASSWORD = 8
