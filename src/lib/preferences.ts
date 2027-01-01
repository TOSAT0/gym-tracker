import { useState } from 'react'

const DEFAULTS = { sound: true, vibration: true, keepAwake: true }

export const CHARTS = ['steps', 'both', 'strength', 'volume'] as const

/** Grafico dell'andamento di un esercizio. */
export type Chart = (typeof CHARTS)[number]

export type Preference = keyof typeof DEFAULTS

const keyOf = (name: Preference) => `preference-${name}`

export function preference(name: Preference): boolean {
  const saved = localStorage.getItem(keyOf(name))
  return saved === null ? DEFAULTS[name] : saved === 'true'
}

export function usePreference(name: Preference) {
  const [value, setValue] = useState(() => preference(name))
  function change(next: boolean) {
    localStorage.setItem(keyOf(name), String(next))
    setValue(next)
  }
  return [value, change] as const
}

const CHART_KEY = 'preference-chart'

export function useChart() {
  const [value, setValue] = useState<Chart>(() => CHARTS.find((chart) => chart === localStorage.getItem(CHART_KEY)) ?? 'steps')
  function change(next: Chart) {
    localStorage.setItem(CHART_KEY, next)
    setValue(next)
  }
  return [value, change] as const
}
