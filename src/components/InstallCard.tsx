import { useInstallPrompt } from '../lib/install'
import { Button } from './Button'

export function InstallCard() {
  const install = useInstallPrompt()
  if (!install) return null
  return (
    <section className="card">
      <h2>Installa l’app sul telefono</h2>
      <p>Si apre a tutto schermo e funziona anche senza rete.</p>
      <Button onClick={install}>Installa</Button>
    </section>
  )
}
