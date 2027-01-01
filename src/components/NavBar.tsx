import type { MouseEvent } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router'
import { HistoryIcon, ListIcon, MachineIcon } from './icons'

const HOME = '/'

export const SECTIONS = [
  { to: HOME, label: 'Allenamenti', Icon: ListIcon },
  { to: '/esercizi', label: 'Esercizi', Icon: MachineIcon },
  { to: '/storico', label: 'Storico', Icon: HistoryIcon },
]

/**
 * Le sezioni non si accumulano nella cronologia: il tasto indietro porta sempre
 * ad Allenamenti e da lì chiude l'app.
 */
export function NavBar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()

  function goHome(event: MouseEvent) {
    const openedFromHome = pathname !== HOME && window.history.state?.idx > 0
    if (!openedFromHome) return
    event.preventDefault()
    void navigate(-1)
  }

  return (
    <nav className="nav" aria-label="Sezioni">
      {SECTIONS.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          end
          replace={pathname !== HOME || to === HOME}
          onClick={to === HOME ? goHome : undefined}
          className="nav-link"
        >
          <Icon />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
