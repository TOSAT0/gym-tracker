import { Choice } from '../components/Choice'
import { Screen } from '../components/Screen'
import { type Appearance, useAppearance } from '../lib/appearance'
import { useGoBack } from '../lib/navigation'

export const STYLE_NAMES: Record<Appearance['style'], string> = { native: 'Native Minimal', glass: 'Glass', pixel: 'Pixel' }

export const COLOR_NAMES: Record<Appearance['color'], string> = {
  violet: 'Violet',
  blue: 'Blue',
  cyan: 'Cyan',
  teal: 'Teal',
  green: 'Green',
  gray: 'Gray',
}

const STYLE_TEXTS: Record<Appearance['style'], string> = {
  native: 'Essential, with Android controls',
  glass: 'Translucent panels on a shaded background',
  pixel: 'Soft shapes and grouped lists',
}

const ZOOM_OPTIONS: { value: Appearance['zoom']; label: string }[] = [
  { value: '90', label: '90%' },
  { value: '100', label: '100%' },
  { value: '110', label: '110%' },
  { value: '120', label: '120%' },
]

const keys = <T extends string>(names: Record<T, string>) => Object.keys(names) as T[]

export function AppearancePage() {
  const goBack = useGoBack('/settings')
  const [{ style, color, zoom }, change] = useAppearance()
  return (
    <Screen title="Appearance" subtitle="Applies only to this phone" onBack={() => goBack()}>
      <section className="group">
        <h2>Style</h2>
        <div className="option-cards" role="radiogroup" aria-label="Style">
          {keys(STYLE_NAMES).map((value) => (
            <label key={value} className="option-card">
              <span className="row-text">
                <strong>{STYLE_NAMES[value]}</strong>
                <span>{STYLE_TEXTS[value]}</span>
              </span>
              <input type="radio" name="style" checked={style === value} onChange={() => change({ style: value })} />
            </label>
          ))}
        </div>
      </section>
      <section className="group">
        <h2>Colour</h2>
        <div className="colors" role="radiogroup" aria-label="Colour">
          {keys(COLOR_NAMES).map((value) => (
            <label key={value}>
              <input type="radio" name="color" data-color={value} checked={color === value} onChange={() => change({ color: value })} />
              {COLOR_NAMES[value]}
            </label>
          ))}
        </div>
        <p className="hint">The muscle colours do not change.</p>
      </section>
      <section className="group">
        <h2>Zoom</h2>
        <Choice variant="tabs" label="Zoom" options={ZOOM_OPTIONS} value={zoom} onChange={(next) => change({ zoom: next })} />
      </section>
    </Screen>
  )
}
