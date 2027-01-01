import { neon } from '@neondatabase/serverless'

export type Statement = [text: string, values?: unknown[]]

export type Row = Record<string, unknown>

/** Esegue i comandi in un'unica transazione e restituisce le righe di ognuno. */
export type Run = (...statements: Statement[]) => Promise<Row[][]>

let run: Run | undefined

export function connect(): Run {
  if (!run) {
    const sql = neon(process.env.DATABASE_URL!)
    run = (...statements) => sql.transaction(statements.map(([text, values = []]) => sql.query(text, values))) as Promise<Row[][]>
  }
  return run
}
