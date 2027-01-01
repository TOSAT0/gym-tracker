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
  const goBack = useGoBack('/impostazioni')
  const { linked } = useOnlineCopy()
  return (
    <Screen title="Copia online" onBack={() => goBack()}>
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
      {phase === 'expired' && <p className="hint">La password è cambiata o il telefono è stato scollegato. I dati qui sul telefono ci sono ancora.</p>}
      {created === undefined && <p className="hint">Controllo la connessione…</p>}
      {created === 'failed' && (
        <section className="group">
          <p className="hint">Per collegare il telefono serve la rete.</p>
          <Button variant="secondary" onClick={check}>
            Riprova
          </Button>
        </section>
      )}
      {created === false && (
        <section className="group">
          <h2>Scegli una password</h2>
          <p className="hint">La scrivi una volta per telefono. Ti serve per ritrovare i dati se lo cambi, quindi conservala.</p>
          <PasswordForm label="Password nuova" isNew confirm="Attiva la copia" onSubmit={(password) => connect(password, true)} />
        </section>
      )}
      {created === true && (
        <section className="group">
          <h2>Collega questo telefono</h2>
          <p className="hint">Con la tua password ritrovi schede, esercizi e allenamenti già salvati online.</p>
          <PasswordForm label="Password" isNew={false} confirm="Collega" onSubmit={(password) => connect(password, false)} />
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
          <p>{waiting === 0 ? 'Non c’è niente da inviare.' : `${count(waiting, 'modifica', 'modifiche')} da inviare.`}</p>
        </div>
        <p className="hint">Parte da sola dopo ogni modifica e a fine allenamento. Senza rete aspetta, e riparte quando la rete torna.</p>
        <Button variant="secondary" disabled={copy.phase === 'working'} onClick={() => void copyNow()}>
          Copia adesso
        </Button>
      </section>
      <section className="group">
        <h2>Password</h2>
        {panel === 'password' ? (
          <>
            <p className="hint">Gli altri telefoni collegati dovranno inserire quella nuova.</p>
            <PasswordForm
              label="Password nuova"
              isNew
              confirm="Cambia password"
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
              {changed ? 'Password cambiata.' : 'Se l’hai dimenticata, da qui ne scegli un’altra.'}
            </p>
            <Button variant="secondary" onClick={() => setPanel('password')}>
              Cambia password
            </Button>
          </>
        )}
      </section>
      <Button variant="secondary" onClick={() => setPanel('leave')}>
        Scollega questo telefono
      </Button>
      {panel === 'leave' && (
        <ConfirmDialog
          title="Scollegare questo telefono?"
          text="I dati restano qui e online, ma le prossime modifiche non vengono più copiate."
          confirm="Scollega"
          onConfirm={() => void disconnect()}
          onCancel={() => setPanel(undefined)}
        />
      )}
    </>
  )
}
