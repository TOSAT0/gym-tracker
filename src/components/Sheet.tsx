import { type ReactNode, useEffect, useRef } from 'react'

type Props = { label: string; className?: string; onClose: () => void; children: ReactNode }

/** Panel over the page, which the Back button also closes. */
export function Sheet({ label, className = 'sheet', onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog
      ref={dialog}
      className={className}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      {children}
    </dialog>
  )
}
