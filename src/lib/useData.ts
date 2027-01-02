import { liveQuery, type Table } from 'dexie'
import { useEffect, useState } from 'react'
import { list } from '../data/db'
import type { Stored } from '../data/types'

/** Items not deleted, updated at every change. Undefined during the first read. */
export function useList<T extends Stored>(table: Table<T, string>): T[] | undefined {
  const [items, setItems] = useState<T[]>()
  useEffect(() => {
    const subscription = liveQuery(() => list(table)).subscribe(setItems)
    return () => subscription.unsubscribe()
  }, [table])
  return items
}
