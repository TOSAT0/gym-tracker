import { type FormEvent, useState } from 'react'
import { MIN_PASSWORD } from '../../server/protocol'
import { RemoteError } from '../data/remote'
import { Button } from './Button'

type Props = {
  label: string
  /** Password to choose, not to recall. */
  isNew: boolean
  confirm: string
  onSubmit: (password: string) => Promise<void>
}

function messageOf(error: unknown): string {
  if (error instanceof RemoteError) {
    if (error.problem === 'offline') return 'You need to be online. Check the connection and try again.'
    if (error.status === 403) return 'Wrong password.'
    if (error.status === 429) return 'Too many attempts. Try again in a quarter of an hour.'
    if (error.status === 409) return 'The password has already been chosen. Go back and reopen this page.'
    if (error.status === 401) return 'This phone is no longer linked.'
  }
  return 'Something went wrong. Try again.'
}

export function PasswordForm({ label, isNew, confirm, onSubmit }: Props) {
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [sending, setSending] = useState(false)
  const [problem, setProblem] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (password.length < MIN_PASSWORD) {
      setProblem(isNew ? `Use at least ${MIN_PASSWORD} characters.` : 'Wrong password.')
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
        <span>Show password</span>
        <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} />
      </label>
      {problem && (
        <p className="hint" role="alert">
          {problem}
        </p>
      )}
      <Button type="submit" disabled={sending}>
        {sending ? 'One moment…' : confirm}
      </Button>
    </form>
  )
}
