import { type FormEvent, useState } from 'react'
import { MIN_PASSWORD } from '../../server/protocol'
import { RemoteError } from '../data/remote'
import { Button } from './Button'

type Props = {
  label: string
  /** Password da scegliere, non da ricordare. */
  isNew: boolean
  confirm: string
  onSubmit: (password: string) => Promise<void>
}

function messageOf(error: unknown): string {
  if (error instanceof RemoteError) {
    if (error.problem === 'offline') return 'Serve la rete. Controlla la connessione e riprova.'
    if (error.status === 403) return 'La password non è giusta.'
    if (error.status === 429) return 'Troppi tentativi. Riprova tra un quarto d’ora.'
    if (error.status === 409) return 'La password è già stata scelta. Torna indietro e riapri la pagina.'
    if (error.status === 401) return 'Questo telefono non è più collegato.'
  }
  return 'Qualcosa non ha funzionato. Riprova.'
}

export function PasswordForm({ label, isNew, confirm, onSubmit }: Props) {
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [sending, setSending] = useState(false)
  const [problem, setProblem] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (password.length < MIN_PASSWORD) {
      setProblem(isNew ? `Servono almeno ${MIN_PASSWORD} caratteri.` : 'La password non è giusta.')
      return
    }
    setSending(true)
    setProblem('')
    try {
      await onSubmit(password)
    } catch (error) {
      setProblem(messageOf(error))
      setSending(false)
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <label className="field">
        {label}
        <input
          type={visible ? 'text' : 'password'}
          value={password}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          autoCapitalize="none"
          spellCheck={false}
          maxLength={200}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      <label className="check-line">
        <span>Mostra la password</span>
        <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} />
      </label>
      {problem && (
        <p className="hint" role="alert">
          {problem}
        </p>
      )}
      <Button type="submit" disabled={sending}>
        {sending ? 'Un momento…' : confirm}
      </Button>
    </form>
  )
}
