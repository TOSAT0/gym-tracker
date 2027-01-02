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
  saved: 'Copy saved in your downloads.',
  restored: 'Data restored.',
  training: 'A workout is in progress. End it before restoring a copy.',
  failed: 'Something went wrong. Your data is unchanged.',
  invalid: 'This file is not a copy of the app’s data.',
  newer: 'The copy comes from a newer version. Update the app and try again.',
}

const present = (records: { deletedAt: number | null }[]) => records.filter(({ deletedAt }) => deletedAt === null).length

function download(backup: Backup) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  // The Swedish date format is already year-month-day.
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
    // Allows choosing the same file again.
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
      <h2>Copy to a file</h2>
      <p className="hint">A file with machines, exercises, plans and workouts. Keep it somewhere other than your phone.</p>
      <div className="button-row">
        <Button variant="secondary" onClick={exportData}>
          Export
        </Button>
        <Button variant="secondary" onClick={() => file.current?.click()}>
          Import
        </Button>
      </div>
      <input ref={file} type="file" hidden aria-label="Copy file" accept=".json,application/json,text/plain,application/octet-stream" onChange={choose} />
      <p className="hint" role="status">
        {MESSAGES[message]}
      </p>
      {chosen && (
        <ConfirmDialog
          title="Restore this copy?"
          text={`It is from ${formatDate(chosen.createdAt)} and contains ${count(present(chosen.plans), 'plan', 'plans')}, ${count(present(chosen.exercises), 'exercise', 'exercises')} and ${count(present(chosen.workouts), 'workout', 'workouts')}. It replaces all the data now in the app${linked ? ' and online' : ''}.`}
          confirm="Restore"
          onConfirm={() => restore(chosen)}
          onCancel={() => setChosen(undefined)}
        />
      )}
    </section>
  )
}
