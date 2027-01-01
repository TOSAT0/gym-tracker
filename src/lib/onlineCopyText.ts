import type { useOnlineCopy } from './onlineCopy'
import { formatDate } from './text'

/** Una riga che dice a che punto è la copia online. */
export function copyStatus({ linked, lastAt, phase }: ReturnType<typeof useOnlineCopy>): string {
  if (phase === 'expired') return 'Serve di nuovo la password'
  if (!linked) return 'Non attiva'
  if (phase === 'working') return 'Copio i dati…'
  if (phase === 'offline') return 'Senza rete, riprovo appena torna'
  if (phase === 'outdated') return 'Aggiorna l’app per continuare a copiare'
  if (phase === 'failed') return 'Copia non riuscita, riprovo tra poco'
  if (lastAt === null) return 'Attiva'
  const today = new Date(lastAt).toDateString() === new Date().toDateString()
  return `Aggiornata ${today ? 'oggi' : `il ${formatDate(lastAt)}`} alle ${new Date(lastAt).toLocaleTimeString('it', { hour: '2-digit', minute: '2-digit' })}`
}
