import { liveQuery } from 'dexie'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { db } from '../data/db'
import * as remote from '../data/remote'
import { link, pending, readLink, syncDb, synchronize, unlink } from '../data/sync'

/** "expired": il telefono era collegato, ma serve di nuovo la password. */
type State = { linked: boolean | null; lastAt: number | null; phase: 'idle' | 'working' | remote.RemoteProblem }

/** Attesa dopo una modifica, per inviarne insieme più di una. */
const DELAY = 3000
const RETRY = 60_000

let state: State = { linked: null, lastAt: null, phase: 'idle' }
const listeners = new Set<() => void>()

function change(next: Partial<State>) {
  state = { ...state, ...next }
  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useOnlineCopy = () => useSyncExternalStore(subscribe, () => state)

/** Elementi cambiati sul telefono e non ancora inviati. */
export function usePending(): number {
  const [total, setTotal] = useState(0)
  useEffect(() => {
    const subscription = liveQuery(() => pending(db, syncDb)).subscribe((found) => setTotal(found.length))
    return () => subscription.unsubscribe()
  }, [])
  return total
}

let timer: ReturnType<typeof setTimeout> | undefined

function plan(delay: number) {
  clearTimeout(timer)
  timer = setTimeout(() => void copyNow(), delay)
}

let running: Promise<void> | undefined

/** Allinea il telefono e i dati online. Se una copia è già in corso aspetta quella. */
export function copyNow(): Promise<void> {
  running ??= copy().finally(() => {
    running = undefined
  })
  return running
}

async function copy(): Promise<void> {
  clearTimeout(timer)
  const current = await readLink(syncDb)
  if (!current) return
  change({ linked: true, phase: 'working' })
  try {
    // Con l'app aperta in due finestre lavora una alla volta.
    await navigator.locks.request('copia-online', () => synchronize(db, syncDb, remote.remoteOf(current.token)))
    change({ phase: 'idle', lastAt: (await readLink(syncDb))?.lastAt ?? null })
  } catch (error) {
    const problem = error instanceof remote.RemoteError ? error.problem : 'failed'
    if (problem === 'expired') {
      await unlink(syncDb)
      change({ linked: false, phase: 'expired', lastAt: null })
      return
    }
    change({ phase: problem })
    if (problem !== 'outdated') plan(RETRY)
  }
}

/** Copia all'avvio, quando torna la rete, quando l'app torna in primo piano e dopo ogni modifica. */
export async function keepCopied(): Promise<void> {
  const current = await readLink(syncDb)
  change({ linked: current !== undefined, lastAt: current?.lastAt ?? null })
  void copyNow()
  window.addEventListener('online', () => void copyNow())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void copyNow()
  })
  liveQuery(() => pending(db, syncDb)).subscribe((found) => {
    if (state.linked && found.length > 0 && state.phase !== 'outdated') plan(DELAY)
  })
}

export async function connect(password: string, create: boolean): Promise<void> {
  await link(syncDb, await remote.enter(password, create))
  change({ linked: true, phase: 'working', lastAt: null })
  void copyNow()
}

export async function changePassword(password: string): Promise<void> {
  const current = await readLink(syncDb)
  if (current) await remote.changePassword(current.token, password)
}

/** I dati restano sia sul telefono sia online. */
export async function disconnect(): Promise<void> {
  await running
  clearTimeout(timer)
  const current = await readLink(syncDb)
  await unlink(syncDb)
  change({ linked: false, phase: 'idle', lastAt: null })
  if (current) await remote.leave(current.token).catch(() => {})
}
