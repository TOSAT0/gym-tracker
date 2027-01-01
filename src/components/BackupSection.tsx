import { type ChangeEvent, useRef, useState } from 'react'
import { type Backup, type BackupError, createBackup, readBackup, restoreBackup } from '../data/backup'
import { db } from '../data/db'
import { activeWorkout } from '../data/workouts'
import { useOnlineCopy } from '../lib/onlineCopy'
import { count, formatDate } from '../lib/text'
import { Button } from './Button'
import { ConfirmDialog } from './ConfirmDialog'

const MESSAGES: Record<'idle' | 'saved' | 'restored' | 'training' | 'failed' | BackupError, string> = {
  idle: '',
  saved: 'Copia salvata tra i file scaricati.',
  restored: 'Dati ripristinati.',
  training: 'Hai un allenamento in corso. Terminalo prima di ripristinare una copia.',
  failed: 'Qualcosa non ha funzionato. I dati sono rimasti come prima.',
  invalid: 'Questo file non è una copia dei dati dell’app.',
  newer: 'La copia viene da una versione più nuova. Aggiorna l’app e riprova.',
}

const present = (records: { deletedAt: number | null }[]) => records.filter(({ deletedAt }) => deletedAt === null).length

function download(backup: Backup) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  // La data svedese è già nel formato anno-mese-giorno.
  link.download = `gym-${new Date(backup.createdAt).toLocaleDateString('sv')}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export function BackupSection() {
  const file = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<keyof typeof MESSAGES>('idle')
  const { linked } = useOnlineCopy()
  const [chosen, setChosen] = useState<Backup>()

  async function exportData() {
    try {
      download(await createBackup(db, Date.now()))
      setMessage('saved')
    } catch {
      setMessage('failed')
    }
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const picked = input.files?.[0]
    if (!picked) return
    setMessage('idle')
    try {
      const backup = await readBackup(await picked.text())
      if (typeof backup === 'string') setMessage(backup)
      else if (await activeWorkout()) setMessage('training')
      else setChosen(backup)
    } catch {
      setMessage('failed')
    }
    // Permette di scegliere di nuovo lo stesso file.
    input.value = ''
  }

  async function restore(backup: Backup) {
    setChosen(undefined)
    try {
      await restoreBackup(db, backup, linked ? Date.now() : undefined)
      setMessage('restored')
    } catch {
      setMessage('failed')
    }
  }

  return (
    <section className="group">
      <h2>Copia in un file</h2>
      <p className="hint">Un file con macchinari, esercizi, schede e allenamenti. Conservalo fuori dal telefono.</p>
      <div className="button-row">
        <Button variant="secondary" onClick={exportData}>
          Esporta
        </Button>
        <Button variant="secondary" onClick={() => file.current?.click()}>
          Importa
        </Button>
      </div>
      <input ref={file} type="file" hidden aria-label="File della copia" accept=".json,application/json,text/plain,application/octet-stream" onChange={choose} />
      <p className="hint" role="status">
        {MESSAGES[message]}
      </p>
      {chosen && (
        <ConfirmDialog
          title="Ripristinare questa copia?"
          text={`È del ${formatDate(chosen.createdAt)} e contiene ${count(present(chosen.plans), 'scheda', 'schede')}, ${count(present(chosen.exercises), 'esercizio', 'esercizi')} e ${count(present(chosen.workouts), 'allenamento', 'allenamenti')}. Prende il posto di tutti i dati che ci sono adesso nell’app${linked ? ' e online' : ''}.`}
          confirm="Ripristina"
          onConfirm={() => restore(chosen)}
          onCancel={() => setChosen(undefined)}
        />
      )}
    </section>
  )
}
