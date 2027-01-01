import type { Setting } from '../data/types'
import { Button } from './Button'
import { Field } from './Field'
import { CloseIcon } from './icons'

type Props = { value: Setting[]; onChange: (value: Setting[]) => void }

export function SettingsField({ value, onChange }: Props) {
  const change = (index: number, part: Partial<Setting>) => onChange(value.map((setting, i) => (i === index ? { ...setting, ...part } : setting)))
  return (
    <section className="group">
      <h2>Regolazioni della macchina</h2>
      {value.length === 0 && <p className="hint">Facoltative: come la imposti per questo esercizio, per esempio sedile 4.</p>}
      {value.map((setting, index) => (
        <div className="setting" key={index}>
          <Field label="Nome" value={setting.name} onChange={(event) => change(index, { name: event.target.value })} />
          <Field label="Valore" value={setting.value} onChange={(event) => change(index, { value: event.target.value })} />
          <button type="button" className="icon-button" aria-label={`Togli la regolazione ${setting.name}`} onClick={() => onChange(value.filter((_, i) => i !== index))}>
            <CloseIcon />
          </button>
        </div>
      ))}
      <Button variant="secondary" onClick={() => onChange([...value, { name: '', value: '' }])}>
        Aggiungi regolazione
      </Button>
    </section>
  )
}
