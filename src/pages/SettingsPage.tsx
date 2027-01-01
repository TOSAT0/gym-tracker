import { useState } from 'react'
import { Link } from 'react-router'
import { BackupSection } from '../components/BackupSection'
import { Button } from '../components/Button'
import { NextIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { playSound, unlockSound, vibrate } from '../lib/alert'
import { useGoBack } from '../lib/navigation'
import { useOnlineCopy } from '../lib/onlineCopy'
import { copyStatus } from '../lib/onlineCopyText'
import { type Preference, usePreference } from '../lib/preferences'
import { updateNow, VERSION_TEXT, wasJustUpdated } from '../lib/updates'

export function SettingsPage() {
  const goBack = useGoBack('/')
  return (
    <Screen title="Impostazioni" onBack={() => goBack()}>
      <section className="group">
        <h2>A fine pausa</h2>
        <Toggle
          name="sound"
          label="Suono"
          onEnable={() => {
            unlockSound()
            playSound()
          }}
        />
        <Toggle name="vibration" label="Vibrazione" onEnable={vibrate} />
      </section>
      <section className="group">
        <h2>Durante l’allenamento</h2>
        <Toggle name="keepAwake" label="Tieni lo schermo acceso" />
      </section>
      <OnlineCopySection />
      <BackupSection />
      <UpdateSection />
    </Screen>
  )
}

function OnlineCopySection() {
  const copy = useOnlineCopy()
  return (
    <section className="group">
      <h2>Copia online</h2>
      <ul className="cards">
        <li>
          <Link className="row" to="/impostazioni/copia-online">
            <span className="row-text">
              <strong>{copyStatus(copy)}</strong>
              <span>{copy.linked ? 'I dati si copiano da soli' : 'Per ritrovare tutto se cambi o perdi il telefono'}</span>
            </span>
            <NextIcon />
          </Link>
        </li>
      </ul>
    </section>
  )
}

const UPDATE_MESSAGES = {
  idle: '',
  updated: 'App aggiornata.',
  searching: 'Cerco una versione nuova…',
  current: 'Hai già l’ultima versione.',
  failed: 'Non riesco ad aggiornare. Controlla la connessione e riprova.',
}

function UpdateSection() {
  const [state, setState] = useState<keyof typeof UPDATE_MESSAGES>(() => (wasJustUpdated() ? 'updated' : 'idle'))

  async function update() {
    setState('searching')
    setState(await updateNow())
  }

  return (
    <section className="group">
      <h2>App</h2>
      <p className="hint">{VERSION_TEXT}</p>
      <Button variant="secondary" disabled={state === 'searching'} onClick={update}>
        Aggiorna
      </Button>
      <p className="hint" role="status">
        {UPDATE_MESSAGES[state]}
      </p>
    </section>
  )
}

/** Accendendo suono o vibrazione se ne sente subito un esempio. */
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
