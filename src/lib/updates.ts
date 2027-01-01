import type { createBrowserRouter } from 'react-router'
import { registerSW } from 'virtual:pwa-register'
import { SECTIONS } from '../components/NavBar'
import { activeWorkout } from '../data/workouts'

const UPDATED_KEY = 'just-updated'

export const VERSION_TEXT = `Versione del ${new Date(__BUILD_TIME__).toLocaleString('it', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`

/** Vero se la versione nuova è già pronta e manca solo di ricaricare la pagina. */
let ready = false

/**
 * Cerca una versione nuova all'avvio e ogni volta che l'app torna in primo piano.
 * La pagina si ricarica solo nelle sezioni principali, mai mentre si compila un modulo
 * o con un allenamento in corso.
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

/** Vero dopo che la pagina si è ricaricata con la versione nuova, chiesta dalle impostazioni. */
export const wasJustUpdated = () => sessionStorage.getItem(UPDATED_KEY) !== null

/** Cerca una versione nuova e la carica appena è scaricata per intero. Restituisce l'esito solo se la pagina non si ricarica. */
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
