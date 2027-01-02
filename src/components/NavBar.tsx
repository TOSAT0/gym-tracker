import type { MouseEvent } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router'
import { BodyIcon, HistoryIcon, ListIcon, MachineIcon } from './icons'

const HOME = '/'

export const SECTIONS = [
  { to: HOME, label: 'Workouts', Icon: ListIcon },
  { to: '/exercises', label: 'Exercises', Icon: MachineIcon },
  { to: '/history', label: 'History', Icon: HistoryIcon },
  { to: '/body', label: 'Body', Icon: BodyIcon },
]

/**
 * Sections do not pile up in the browser history: the back button always leads
 * to Workouts, and from there it closes the app.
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
    <nav className="nav" aria-label="Sections">
      {SECTIONS.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          end
          replace={pathname !== HOME || to === HOME}
          onClick={to === HOME ? goHome : undefined}
          className="nav-link"
        >
          {({ isActive }) => (
            <>
              <Icon filled={isActive} />
              <span>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
