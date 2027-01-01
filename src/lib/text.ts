const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** Vero se ogni parola cercata compare nel testo, senza badare a maiuscole e accenti. */
export function matches(query: string, ...fields: string[]): boolean {
  const text = plain(fields.join(' '))
  return plain(query)
    .split(/\s+/)
    .every((word) => text.includes(word))
}

export const sameName = (a: string, b: string) => plain(a.trim()) === plain(b.trim())

export const byName = <T,>(name: (item: T) => string) => (a: T, b: T) => name(a).localeCompare(name(b), 'it')

/** Legge un numero scritto con la virgola o con il punto. Null se non è un numero positivo. */
export function parseDecimal(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'))
  return Number.isFinite(value) && value > 0 ? value : null
}

/** Secondi come minuti e secondi, per esempio 1:30. */
export const formatClock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

export const formatDecimal = (value: number) => String(value).replace('.', ',')

/** Data come "giovedì 31 dicembre", con l'iniziale maiuscola. */
export function formatDay(date: number): string {
  const text = new Date(date).toLocaleDateString('it', { weekday: 'long', day: 'numeric', month: 'long' })
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export const formatDate = (date: number) => new Date(date).toLocaleDateString('it', { day: 'numeric', month: 'long' })

export const count = (amount: number, one: string, many: string) => `${amount} ${amount === 1 ? one : many}`
