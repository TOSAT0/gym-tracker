import { useEffect, useState } from 'react'
import { Button } from '../components/Button'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PasswordForm } from '../components/PasswordForm'
import { Screen } from '../components/Screen'
import { passwordExists } from '../data/remote'
import { useGoBack } from '../lib/navigation'
import { changePassword, connect, copyNow, disconnect, useOnlineCopy, usePending } from '../lib/onlineCopy'
import { copyStatus } from '../lib/onlineCopyText'
import { count } from '../lib/text'

export function OnlineCopyPage() {
  const goBack = useGoBack('/settings/data')
  const { linked } = useOnlineCopy()
  return (
    <Screen title="Online copy" onBack={() => goBack()}>
      {linked === true && <Linked />}
      {linked === false && <Unlinked />}
    </Screen>
  )
}

function Unlinked() {
  const { phase } = useOnlineCopy()
  const [created, setCreated] = useState<boolean | 'failed'>()

  const check = () => {
    setCreated(undefined)
    passwordExists().then(setCreated, () => setCreated('failed'))
  }
  useEffect(check, [])

  return (
    <>
      {phase === 'expired' && <p className="hint">The password was changed or this phone was unlinked. The data on this phone is still here.</p>}
      {created === undefined && <p className="hint">Checking the connection…</p>}
      {created === 'failed' && (
        <section className="group">
          <p className="hint">You need to be online to link this phone.</p>
          <Button variant="secondary" onClick={check}>
            Try again
          </Button>
        </section>
      )}
      {created === false && (
        <section className="group">
          <h2>Choose a password</h2>
          <p className="hint">You enter it once per phone. You need it to get your data back if you change phone, so keep it safe.</p>
          <PasswordForm label="New password" isNew confirm="Turn on the copy" onSubmit={(password) => connect(password, true)} />
        </section>
      )}
      {created === true && (
        <section className="group">
          <h2>Link this phone</h2>
          <p className="hint">Your password brings back the plans, exercises and workouts already saved online.</p>
          <PasswordForm label="Password" isNew={false} confirm="Link" onSubmit={(password) => connect(password, false)} />
        </section>
      )}
    </>
  )
}

function Linked() {
  const copy = useOnlineCopy()
  const waiting = usePending()
  const [panel, setPanel] = useState<'password' | 'leave'>()
  const [changed, setChanged] = useState(false)

  return (
    <>
      <section className="group">
        <div className="card" role="status">
          <strong>{copyStatus(copy)}</strong>
          <p>{waiting === 0 ? 'Nothing to send.' : `${count(waiting, 'change', 'changes')} to send.`}</p>
        </div>
        <p className="hint">It starts by itself after each change and at the end of a workout. Offline it waits, and starts again once connected.</p>
        <Button variant="secondary" disabled={copy.phase === 'working'} onClick={() => void copyNow()}>
          Copy now
        </Button>
      </section>
      <section className="group">
        <h2>Password</h2>
        {panel === 'password' ? (
          <>
            <p className="hint">The other linked phones will have to enter the new one.</p>
            <PasswordForm
              label="New password"
              isNew
              confirm="Change password"
              onSubmit={async (password) => {
                await changePassword(password)
                setPanel(undefined)
                setChanged(true)
              }}
            />
          </>
        ) : (
          <>
            <p className="hint" role="status">
              {changed ? 'Password changed.' : 'If you forgot it, you can choose another one here.'}
            </p>
            <Button variant="secondary" onClick={() => setPanel('password')}>
              Change password
            </Button>
          </>
        )}
      </section>
      <Button variant="secondary" onClick={() => setPanel('leave')}>
        Unlink this phone
      </Button>
      {panel === 'leave' && (
        <ConfirmDialog
          title="Unlink this phone?"
          text="The data stays here and online, but the next changes will not be copied."
          confirm="Unlink"
          onConfirm={() => void disconnect()}
          onCancel={() => setPanel(undefined)}
        />
      )}
    </>
  )
}
