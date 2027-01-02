import { useInstallPrompt } from '../lib/install'
import { Button } from './Button'

export function InstallCard() {
  const install = useInstallPrompt()
  if (!install) return null
  return (
    <section className="card">
      <h2>Install the app on your phone</h2>
      <p>It opens full screen and also works offline.</p>
      <Button onClick={install}>Install</Button>
    </section>
  )
}
