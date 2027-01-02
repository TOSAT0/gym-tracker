import type { Setting } from '../data/types'
import { Button } from './Button'
import { Field } from './Field'
import { CloseIcon } from './icons'

type Props = { value: Setting[]; onChange: (value: Setting[]) => void }

export function SettingsField({ value, onChange }: Props) {
  const change = (index: number, part: Partial<Setting>) => onChange(value.map((setting, i) => (i === index ? { ...setting, ...part } : setting)))
  return (
    <section className="group">
      <h2>Machine adjustments</h2>
      {value.length === 0 && <p className="hint">Optional: how you set it up for this exercise, for example seat 4.</p>}
      {value.map((setting, index) => (
        <div className="setting" key={index}>
          <Field label="Name" value={setting.name} onChange={(event) => change(index, { name: event.target.value })} />
          <Field label="Value" value={setting.value} onChange={(event) => change(index, { value: event.target.value })} />
          <button type="button" className="icon-button" aria-label={`Remove the adjustment ${setting.name}`} onClick={() => onChange(value.filter((_, i) => i !== index))}>
            <CloseIcon />
          </button>
        </div>
      ))}
      <Button variant="secondary" onClick={() => onChange([...value, { name: '', value: '' }])}>
        Add an adjustment
      </Button>
    </section>
  )
}
