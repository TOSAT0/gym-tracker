import type { useOnlineCopy } from './onlineCopy'
import { formatDate, LOCALE } from './text'

/** One line on the state of the online copy. */
export function copyStatus({ linked, lastAt, phase }: ReturnType<typeof useOnlineCopy>): string {
  if (phase === 'expired') return 'Password needed again'
  if (!linked) return 'Not active'
  if (phase === 'working') return 'Copying the data…'
  if (phase === 'offline') return 'Offline, trying again once connected'
  if (phase === 'outdated') return 'Update the app to keep copying'
  if (phase === 'failed') return 'Copy failed, trying again soon'
  if (lastAt === null) return 'Active'
  const today = new Date(lastAt).toDateString() === new Date().toDateString()
  return `Updated ${today ? 'today' : `on ${formatDate(lastAt)}`} at ${new Date(lastAt).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })}`
}
