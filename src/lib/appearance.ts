import { useSyncExternalStore } from 'react'

export const STYLES = ['native', 'glass', 'pixel'] as const
export const COLORS = ['violet', 'blue', 'cyan', 'teal', 'green', 'gray'] as const
export const ZOOMS = ['90', '100', '110', '120'] as const

/** Look of the app. Styles and colours are in src/styles. */
export type Appearance = { style: (typeof STYLES)[number]; color: (typeof COLORS)[number]; zoom: (typeof ZOOMS)[number] }

/** Below this width, in already zoomed pixels, some rows get tighter. */
const NARROW = 380
const TIGHT = 345

const keyOf = (name: keyof Appearance) => `preference-${name}`

function saved<T extends string>(name: keyof Appearance, values: readonly T[], initial: T): T {
  const value = localStorage.getItem(keyOf(name))
  return values.find((each) => each === value) ?? initial
}

let current: Appearance = {
  style: saved('style', STYLES, 'native'),
  color: saved('color', COLORS, 'violet'),
  zoom: saved('zoom', ZOOMS, '100'),
}

const listeners = new Set<() => void>()

/** How much the app's pixels are enlarged compared with the screen's. */
export const zoomFactor = () => Number(current.zoom) / 100

function apply() {
  const { dataset, style } = document.documentElement
  dataset.style = current.style
  dataset.color = current.color
  style.zoom = String(zoomFactor())
  const width = window.innerWidth / zoomFactor()
  dataset.width = width <= TIGHT ? 'narrow tight' : width <= NARROW ? 'narrow' : ''
}

export function startAppearance() {
  apply()
  window.addEventListener('resize', apply)
}

function change(next: Partial<Appearance>) {
  current = { ...current, ...next }
  for (const [name, value] of Object.entries(next)) localStorage.setItem(keyOf(name as keyof Appearance), value)
  apply()
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useAppearance = () => [useSyncExternalStore(subscribe, () => current), change] as const
