import { useState } from 'react'
import { formatDecimal } from '../lib/text'

type Props = {
  label: string
  value: number
  min: number
  integer?: boolean
  onChange: (value: number) => void
  /** Called when typing is finished. */
  onDone?: () => void
}

/** Number typed on the keyboard. */
export function NumberBox({ label, value, min, integer = false, onChange, onDone }: Props) {
  const [text, setText] = useState<string | null>(null)

  function write(typed: string) {
    setText(typed)
    const number = Number(typed.trim().replace(',', '.'))
    if (typed.trim() === '' || !Number.isFinite(number) || number < min || (integer && !Number.isInteger(number))) return
    onChange(number)
  }

  return (
    <input
      className="number-box"
      aria-label={label}
      inputMode={integer ? 'numeric' : 'decimal'}
      enterKeyHint="done"
      autoComplete="off"
      maxLength={6}
      value={text ?? formatDecimal(value)}
      onFocus={(event) => event.target.select()}
      onChange={(event) => write(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return
        event.preventDefault()
        event.currentTarget.blur()
      }}
      onBlur={() => {
        setText(null)
        onDone?.()
      }}
    />
  )
}
