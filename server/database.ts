import { neon } from '@neondatabase/serverless'

export type Statement = [text: string, values?: unknown[]]

export type Row = Record<string, unknown>

/** Runs the statements in a single transaction and returns the rows of each one. */
export type Run = (...statements: Statement[]) => Promise<Row[][]>

let run: Run | undefined

export function connect(): Run {
  if (!run) {
    const sql = neon(process.env.DATABASE_URL!)
    run = (...statements) => sql.transaction(statements.map(([text, values = []]) => sql.query(text, values))) as Promise<Row[][]>
  }
  return run
}
