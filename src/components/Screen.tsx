import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { Button } from './Button'
import { BackIcon } from './icons'

type Props = {
  title: string
  subtitle?: ReactNode
  /** Shows the back arrow. */
  onBack?: () => void
  action?: ReactNode
  footer?: ReactNode
  /** Highlighted header, for editing screens. */
  highlighted?: boolean
  /** Tells apart the pages that alternate at the same address: each one starts from the top. */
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
            <button type="button" className="icon-button" aria-label="Back" onClick={onBack}>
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
      title="Editing"
      subtitle={`${name}. Nothing changes until you tap Save.`}
      highlighted
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          {saveButton}
        </>
      }
    >
      {children}
    </Screen>
  )
}
