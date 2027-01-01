import { Choice } from './Choice'

export function SidesField({ value, onChange }: { value: boolean; onChange: (oneSide: boolean) => void }) {
  return (
    <section className="group">
      <h2>Come lo fai</h2>
      <Choice
        variant="chips"
        label="Come lo fai"
        value={value ? 'one' : 'both'}
        onChange={(side) => onChange(side === 'one')}
        options={[
          { value: 'both', label: 'Due lati insieme' },
          { value: 'one', label: 'Un lato alla volta' },
        ]}
      />
    </section>
  )
}
