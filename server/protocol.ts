export const KINDS = ['machines', 'exercises', 'plans', 'workouts', 'goals', 'weighings', 'measures'] as const

export type Kind = (typeof KINDS)[number]

export type RemoteRecord = { kind: Kind; data: { id: string; updatedAt: number } }

/** Records changed after the given number, in order. "oldest" and "newest" are the database versions of the phones that sent them, null if there is nothing yet. */
export type Page = {
  records: RemoteRecord[]
  cursor: number
  more: boolean
  oldest: number | null
  newest: number | null
}

export const MIN_PASSWORD = 8
