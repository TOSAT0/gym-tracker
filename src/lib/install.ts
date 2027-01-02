import { useSyncExternalStore } from 'react'

type InstallPromptEvent = Event & { prompt: () => Promise<unknown> }

let pending: InstallPromptEvent | null = null
const listeners = new Set<() => void>()

function setPending(event: InstallPromptEvent | null) {
  pending = event
  listeners.forEach((notify) => notify())
}

// The browser sends the event only once, even before the page is ready.
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  setPending(event as InstallPromptEvent)
})
window.addEventListener('appinstalled', () => setPending(null))

function install() {
  void pending?.prompt()
  setPending(null)
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

export function useInstallPrompt() {
  return useSyncExternalStore(subscribe, () => pending) ? install : null
}
