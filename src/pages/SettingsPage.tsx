import { type ReactNode, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../components/Button'
import { CloudIcon, NextIcon, PaletteIcon, TimerIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { useAppearance } from '../lib/appearance'
import { useGoBack } from '../lib/navigation'
import { useOnlineCopy } from '../lib/onlineCopy'
import { copyStatus } from '../lib/onlineCopyText'
import { updateNow, VERSION_TEXT, wasJustUpdated } from '../lib/updates'
import { COLOR_NAMES, STYLE_NAMES } from './AppearancePage'

export function SettingsPage() {
  const goBack = useGoBack('/')
  const [{ style, color, zoom }] = useAppearance()
  const copy = useOnlineCopy()
  return (
    <Screen title="Settings" onBack={() => goBack()}>
      <ul className="rows">
        <Entry to="appearance" icon={<PaletteIcon />} name="Appearance" text={`${STYLE_NAMES[style]}, ${COLOR_NAMES[color].toLowerCase()}, zoom ${zoom}%`} />
        <Entry to="workout" icon={<TimerIcon />} name="Workout" text="Sound, vibration and screen on" />
        <Entry to="data" icon={<CloudIcon />} name="Data and backups" text={`Online copy: ${copyStatus(copy).toLowerCase()}`} />
      </ul>
      <UpdateSection />
    </Screen>
  )
}

function Entry({ to, icon, name, text }: { to: string; icon: ReactNode; name: string; text: string }) {
  return (
    <li>
      <Link className="row" to={`/settings/${to}`}>
        {icon}
        <span className="row-text">
          <strong>{name}</strong>
          <span>{text}</span>
        </span>
        <NextIcon />
      </Link>
    </li>
  )
}

const UPDATE_MESSAGES = {
  idle: '',
  updated: 'App updated.',
  searching: 'Looking for a new version…',
  current: 'You already have the latest version.',
  failed: 'Update failed. Check the connection and try again.',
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
        Update
      </Button>
      <p className="hint" role="status">
        {UPDATE_MESSAGES[state]}
      </p>
    </section>
  )
}
