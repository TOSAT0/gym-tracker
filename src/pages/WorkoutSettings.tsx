import { Screen } from '../components/Screen'
import { playSound, unlockSound, vibrate } from '../lib/alert'
import { useGoBack } from '../lib/navigation'
import { type Preference, usePreference } from '../lib/preferences'

export function WorkoutSettings() {
  const goBack = useGoBack('/settings')
  return (
    <Screen title="Workout" onBack={() => goBack()}>
      <section className="group">
        <h2>At the end of a rest</h2>
        <Toggle
          name="sound"
          label="Sound"
          onEnable={() => {
            unlockSound()
            playSound()
          }}
        />
        <Toggle name="vibration" label="Vibration" onEnable={vibrate} />
      </section>
      <section className="group">
        <h2>During the workout</h2>
        <Toggle name="keepAwake" label="Keep the screen on" />
      </section>
    </Screen>
  )
}

/** Turning on sound or vibration plays a sample right away. */
function Toggle({ name, label, onEnable }: { name: Preference; label: string; onEnable?: () => void }) {
  const [value, change] = usePreference(name)
  return (
    <label className="check-line">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={value}
        onChange={(event) => {
          change(event.target.checked)
          if (event.target.checked) onEnable?.()
        }}
      />
    </label>
  )
}
