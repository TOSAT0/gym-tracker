import { Choice } from './Choice'

export function SidesField({ value, onChange }: { value: boolean; onChange: (oneSide: boolean) => void }) {
  return (
    <section className="group">
      <h2>How you do it</h2>
      <Choice
        variant="chips"
        label="How you do it"
        value={value ? 'one' : 'both'}
        onChange={(side) => onChange(side === 'one')}
        options={[
          { value: 'both', label: 'Both sides together' },
          { value: 'one', label: 'One side at a time' },
        ]}
      />
    </section>
  )
}
