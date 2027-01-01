import type { Page, RemoteRecord } from '../../server/protocol'

/** "offline": nessuna risposta. "expired": il telefono non è più collegato. "outdated": serve una versione più nuova dell'app. */
export type RemoteProblem = 'offline' | 'expired' | 'outdated' | 'failed'

export class RemoteError extends Error {
  readonly problem: RemoteProblem
  readonly status: number

  constructor(problem: RemoteProblem, status = 0) {
    super(problem)
    this.problem = problem
    this.status = status
  }
}

export type Remote = {
  read: (after: number) => Promise<Page>
  write: (version: number, records: RemoteRecord[]) => Promise<void>
}

const TIMEOUT = 30_000

async function call(path: string, method: string, token: string | null, body?: unknown): Promise<Response> {
  let response: Response
  try {
    response = await fetch(path, {
      method,
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT),
      headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body !== undefined && { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new RemoteError('offline')
  }
  if (!response.ok) throw new RemoteError(response.status === 401 ? 'expired' : 'failed', response.status)
  return response
}

export const remoteOf = (token: string): Remote => ({
  read: async (after) => (await call(`/api/records?after=${after}`, 'GET', token)).json(),
  write: async (version, records) => {
    try {
      await call('/api/records', 'POST', token, { version, records })
    } catch (error) {
      throw error instanceof RemoteError && error.status === 409 ? new RemoteError('outdated', 409) : error
    }
  },
})

export const passwordExists = async (): Promise<boolean> => (await (await call('/api/access', 'GET', null)).json()).created

/** Restituisce il codice che identifica questo telefono. */
export const enter = async (password: string, create: boolean): Promise<string> => (await (await call('/api/access', 'POST', null, { password, create })).json()).token

export async function changePassword(token: string, password: string): Promise<void> {
  await call('/api/access', 'PUT', token, { password })
}

export async function leave(token: string): Promise<void> {
  await call('/api/access', 'DELETE', token)
}
