import { useEffect, useRef } from 'react'
import { Button } from './Button'

type Props = {
  title: string
  text: string
  confirm: string
  cancel?: string
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({ title, text, confirm, cancel = 'Annulla', onConfirm, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="dialog"
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
    >
      <h2 id="dialog-title">{title}</h2>
      <p>{text}</p>
      <div className="button-row">
        <Button variant="secondary" onClick={onCancel}>
          {cancel}
        </Button>
        <Button onClick={onConfirm}>{confirm}</Button>
      </div>
    </dialog>
  )
}

export function UnsavedDialog({ onLeave, onStay }: { onLeave: () => void; onStay: () => void }) {
  return (
    <ConfirmDialog
      title="Uscire senza salvare?"
      text="Le modifiche fatte in questa schermata andranno perse."
      confirm="Esci"
      cancel="Resta"
      onConfirm={onLeave}
      onCancel={onStay}
    />
  )
}
