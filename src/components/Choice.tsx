type Option<T extends string> = { value: T; label: string }

type Props<T extends string> = {
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  /** "tabs": poche voci affiancate. "chips": elenco di filtri. */
  variant: 'tabs' | 'chips'
}

export function Choice<T extends string>({ label, options, value, onChange, variant }: Props<T>) {
  return (
    <div role="group" aria-label={label} className={variant}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  )
}
