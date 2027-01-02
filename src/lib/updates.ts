import type { createBrowserRouter } from 'react-router'
import { registerSW } from 'virtual:pwa-register'
import { SECTIONS } from '../components/NavBar'
import { activeWorkout } from '../data/workouts'
import { LOCALE } from './text'

const UPDATED_KEY = 'just-updated'

export const VERSION_TEXT = `Version of ${new Date(__BUILD_TIME__).toLocaleString(LOCALE, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`

/** True if the new version is ready and only a page reload is missing. */
let ready = false

/**
 * Looks for a new version at start and whenever the app returns to the foreground.
 * The page reloads only in the main sections, never while filling in a form
 * or with a workout in progress.
 */
export function keepUpdated(router: ReturnType<typeof createBrowserRouter>) {
  const reloadIfFree = async () => {
    const training = await activeWorkout()
    if (!training && SECTIONS.some(({ to }) => to === router.state.location.pathname)) window.location.reload()
  }
  registerSW({
    immediate: true,
    onNeedReload() {
      ready = true
      router.subscribe(() => void reloadIfFree())
      void reloadIfFree()
    },
    onRegisteredSW(_url, registration) {
      const check = () => {
        if (document.visibilityState === 'visible') registration?.update().catch(() => {})
      }
      check()
      document.addEventListener('visibilitychange', check)
    },
  })
}

/** True after the page reloaded with the new version, requested from the settings. */
export const wasJustUpdated = () => sessionStorage.getItem(UPDATED_KEY) !== null

/** Looks for a new version and loads it once fully downloaded. Returns the outcome only if the page does not reload. */
export async function updateNow(): Promise<'current' | 'failed'> {
  sessionStorage.removeItem(UPDATED_KEY)
  const registration = await navigator.serviceWorker?.getRegistration()
  if (!registration) return 'failed'
  if (!ready) {
    try {
      await registration.update()
    } catch {
      return 'failed'
    }
    const worker = registration.installing ?? registration.waiting
    if (worker && !(await isActivated(worker))) return 'failed'
    if (!worker && !ready) return 'current'
  }
  sessionStorage.setItem(UPDATED_KEY, 'true')
  window.location.reload()
  return new Promise(() => {})
}

function isActivated(worker: ServiceWorker): Promise<boolean> {
  return new Promise((resolve) => {
    const check = () => {
      if (worker.state === 'activated') resolve(true)
      else if (worker.state === 'redundant') resolve(false)
    }
    worker.addEventListener('statechange', check)
    check()
  })
}
