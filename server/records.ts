import { deviceOf } from './access.js'
import type { Row, Run } from './database.js'
import { readJson } from './http.js'
import { type Kind, KINDS, type Page, type RemoteRecord } from './protocol.js'

const PAGE = 200

const isRecord = (value: unknown): value is RemoteRecord => {
  const { kind, data } = (value ?? {}) as Partial<RemoteRecord>
  return KINDS.includes(kind as Kind) && typeof data?.id === 'string' && Number.isSafeInteger(data.updatedAt)
}

export async function readRecords(request: Request, run: Run): Promise<Response> {
  if (!(await deviceOf(request, run))) return new Response(null, { status: 401 })
  const after = Number(new URL(request.url).searchParams.get('after') ?? 0)
  if (!Number.isSafeInteger(after)) return new Response(null, { status: 400 })
  const [rows, versions] = await run(
    ['select kind, data, revision::float8 as revision from records where revision > $1 order by revision limit $2', [after, PAGE]],
    ['select min(version) as oldest, max(version) as newest from records'],
  )
  const page: Page = {
    records: rows!.map(({ kind, data }) => ({ kind, data }) as RemoteRecord),
    cursor: (rows!.at(-1)?.revision as number | undefined) ?? after,
    more: rows!.length === PAGE,
    ...(versions![0] as Row & Pick<Page, 'oldest' | 'newest'>),
  }
  return Response.json(page)
}

/** Salva i record più recenti di quelli presenti. Un telefono con l'app non aggiornata non può scrivere. */
export async function writeRecords(request: Request, run: Run): Promise<Response> {
  if (!(await deviceOf(request, run))) return new Response(null, { status: 401 })
  const body = await readJson(request)
  const { version, records } = body ?? {}
  if (!Number.isInteger(version) || !Array.isArray(records) || !records.every(isRecord)) return new Response(null, { status: 400 })
  const [, , newest] = await run(
    // Una scrittura alla volta: i numeri di revisione diventano visibili in ordine e nessuna lettura ne salta uno.
    ['select pg_advisory_xact_lock(1)'],
    [
      `insert into records (kind, id, version, updated_at, data, revision)
       select kind, data->>'id', $1::int, (data->>'updatedAt')::bigint, data, nextval('records_revision')
       from jsonb_to_recordset($2::jsonb) as sent (kind text, data jsonb)
       where $1::int >= coalesce((select max(version) from records), 0)
       on conflict (kind, id) do update
       set version = excluded.version, updated_at = excluded.updated_at, data = excluded.data, revision = excluded.revision
       where (excluded.updated_at, excluded.version) > (records.updated_at, records.version)`,
      [version, JSON.stringify(records)],
    ],
    ['select max(version) as newest from records'],
  )
  return new Response(null, { status: ((newest![0]?.newest as number | null) ?? 0) > (version as number) ? 409 : 204 })
}
