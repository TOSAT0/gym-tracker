import { useRef } from 'react'
import { useBlocker, useNavigate } from 'react-router'

/** Torna alla schermata precedente, o indietro di più passi. Se l'app è stata aperta direttamente qui, va a quella indicata. */
export function useGoBack(fallback: string) {
  const navigate = useNavigate()
  return (steps = 1) => {
    if (window.history.state?.idx >= steps) void navigate(-steps)
    else void navigate(fallback, { replace: true })
  }
}

/** Torna ad Allenamenti, che sta sempre all'inizio della cronologia. */
export function useGoHome() {
  const goBack = useGoBack('/')
  return () => goBack(Math.max(1, window.history.state?.idx ?? 0))
}

/** Ferma l'uscita da un modulo con modifiche non salvate. Le schermate interne al modulo restano libere. */
export function useUnsavedChanges(changed: boolean, base: string) {
  const allowed = useRef(false)
  const blocker = useBlocker(({ nextLocation }) => {
    const inside = nextLocation.pathname === base || nextLocation.pathname.startsWith(`${base}/`)
    return changed && !allowed.current && !inside
  })
  return {
    /** Da chiamare dopo il salvataggio, prima di uscire. */
    allowExit: () => {
      allowed.current = true
    },
    asking: blocker.state === 'blocked',
    leave: () => blocker.proceed?.(),
    stay: () => blocker.reset?.(),
  }
}

/** Indirizzo dell'andamento di un esercizio su una macchina. */
export const trendPath = (exerciseId: string, machineId: string | null) => `/storico/esercizi/${exerciseId}${machineId ? `/${machineId}` : ''}`
