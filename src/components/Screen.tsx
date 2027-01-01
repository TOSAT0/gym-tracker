import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { Button } from './Button'
import { BackIcon } from './icons'

type Props = {
  title: string
  subtitle?: string
  /** Mostra la freccia per tornare indietro. */
  onBack?: () => void
  action?: ReactNode
  footer?: ReactNode
  /** Intestazione in evidenza, per le schermate di modifica. */
  highlighted?: boolean
  /** Distingue le pagine che si alternano allo stesso indirizzo: ognuna parte dall'inizio. */
  page?: string
  children: ReactNode
}

const scrollPositions = new Map<string, number>()

export function Screen({ title, subtitle, onBack, action, footer, highlighted, page, children }: Props) {
  const main = useRef<HTMLElement>(null)
  const location = useLocation()
  const key = page === undefined ? location.key : `${location.key}/${page}`

  useEffect(() => {
    document.title = `${title} - Gym`
  }, [title])

  useLayoutEffect(() => {
    const element = main.current
    if (!element) return
    element.scrollTop = scrollPositions.get(key) ?? (page === undefined ? element.scrollTop : 0)
    const remember = () => scrollPositions.set(key, element.scrollTop)
    element.addEventListener('scroll', remember, { passive: true })
    return () => element.removeEventListener('scroll', remember)
  }, [key, page])

  return (
    <>
      <main className="screen" ref={main}>
        <header className={highlighted ? 'screen-header highlighted' : 'screen-header'}>
          {onBack && (
            <button type="button" className="icon-button" aria-label="Indietro" onClick={onBack}>
              <BackIcon />
            </button>
          )}
          <div className="screen-title">
            <h1 className={onBack || highlighted ? 'small' : undefined}>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </header>
        {children}
      </main>
      {footer && <footer className="screen-footer">{footer}</footer>}
    </>
  )
}

type EditingProps = { name: string; onCancel: () => void; saveButton: ReactNode; children: ReactNode }

export function EditingScreen({ name, onCancel, saveButton, children }: EditingProps) {
  return (
    <Screen
      title="Stai modificando"
      subtitle={`${name}. Nulla cambia finché non tocchi Salva.`}
      highlighted
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>
            Annulla
          </Button>
          {saveButton}
        </>
      }
    >
      {children}
    </Screen>
  )
}
