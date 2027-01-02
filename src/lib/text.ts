/** Language of dates, lists and sorting. */
export const LOCALE = 'en-GB'

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** True if every searched word appears in the text, ignoring case and accents. */
export function matches(query: string, ...fields: string[]): boolean {
  const text = plain(fields.join(' '))
  return plain(query)
    .split(/\s+/)
    .every((word) => text.includes(word))
}

export const byName = <T,>(name: (item: T) => string) => (a: T, b: T) => name(a).localeCompare(name(b), LOCALE)

/** Reads a number written with a point or a comma. Null if it is not a positive number. */
export function parseDecimal(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'))
  return Number.isFinite(value) && value > 0 ? value : null
}

/** Seconds as minutes and seconds, for example 1:30. */
export const formatClock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

export const formatDecimal = (value: number) => String(value)

/** Date like "Thursday 31 December". */
export const formatDay = (date: number) => new Date(date).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })

export const formatDate = (date: number) => new Date(date).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' })

export const count = (amount: number, one: string, many: string) => `${amount} ${amount === 1 ? one : many}`
