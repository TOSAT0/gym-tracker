import { useRef } from 'react'
import { useBlocker, useNavigate } from 'react-router'

/** Goes back to the previous screen, or several steps back. If the app was opened right here, it goes to the given one. */
export function useGoBack(fallback: string) {
  const navigate = useNavigate()
  return (steps = 1) => {
    if (window.history.state?.idx >= steps) void navigate(-steps)
    else void navigate(fallback, { replace: true })
  }
}

/** Goes back to Workouts, which is always at the start of the browser history. */
export function useGoHome() {
  const goBack = useGoBack('/')
  return () => goBack(Math.max(1, window.history.state?.idx ?? 0))
}

/** Stops leaving a form with unsaved changes. The form's own inner screens stay free. */
export function useUnsavedChanges(changed: boolean, base: string) {
  const allowed = useRef(false)
  const blocker = useBlocker(({ nextLocation }) => {
    const inside = nextLocation.pathname === base || nextLocation.pathname.startsWith(`${base}/`)
    return changed && !allowed.current && !inside
  })
  return {
    /** To be called after saving, before leaving. */
    allowExit: () => {
      allowed.current = true
    },
    asking: blocker.state === 'blocked',
    leave: () => blocker.proceed?.(),
    stay: () => blocker.reset?.(),
  }
}

/** Path of the trend of an exercise on a machine. */
export const trendPath = (exerciseId: string, machineId: string | null) => `/history/exercises/${exerciseId}${machineId ? `/${machineId}` : ''}`
