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

export function ConfirmDialog({ title, text, confirm, cancel = 'Cancel', onConfirm, onCancel }: Props) {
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
      title="Leave without saving?"
      text="The changes made on this screen will be lost."
      confirm="Leave"
      cancel="Stay"
      onConfirm={onLeave}
      onCancel={onStay}
    />
  )
}
