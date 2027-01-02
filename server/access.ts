import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import type { Run } from './database.js'
import { readJson } from './http.js'
import { MIN_PASSWORD } from './protocol.js'

const MAX_PASSWORD = 200
const MAX_FAILURES = 10

const derive = promisify<string, string, number, Buffer>(scrypt)

const hashOf = async (password: string, salt: string) => (await derive(password.normalize('NFC'), salt, 64)).toString('hex')

const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex')

const sameHash = (a: string, b: string) => timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'))

const validPassword = (value: unknown): value is string => typeof value === 'string' && value.length >= MIN_PASSWORD && value.length <= MAX_PASSWORD

/** Code of the device making the request, if it is one of the linked ones. */
export async function deviceOf(request: Request, run: Run): Promise<string | null> {
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1]
  if (!token) return null
  const hash = tokenHash(token)
  const [found] = await run(['select 1 from devices where token_hash = $1', [hash]])
  return found!.length > 0 ? hash : null
}

async function addDevice(run: Run): Promise<Response> {
  const token = randomBytes(32).toString('base64url')
  await run(['insert into devices (token_hash) values ($1)', [tokenHash(token)]], ['delete from failed_logins'])
  return Response.json({ token })
}

/** Tells whether the password has already been chosen. */
export async function readAccess(run: Run): Promise<Response> {
  const [access] = await run(['select 1 from access'])
  return Response.json({ created: access!.length > 0 })
}

/** Links a device. The first time it sets the password, then it checks it. */
export async function enter(request: Request, run: Run): Promise<Response> {
  const body = await readJson(request)
  if (!validPassword(body?.password)) return new Response(null, { status: 400 })
  const { password } = body

  if (body.create === true) {
    const salt = randomBytes(16).toString('hex')
    const [created] = await run(['insert into access (salt, hash) values ($1, $2) on conflict do nothing returning id', [salt, await hashOf(password, salt)]])
    return created!.length > 0 ? addDevice(run) : new Response(null, { status: 409 })
  }

  // The attempt is counted before the check, so many requests at once cannot exceed the limit.
  const [, , failures, access] = await run(
    ["delete from failed_logins where at < now() - interval '15 minutes'"],
    ['insert into failed_logins default values'],
    ['select count(*)::int as total from failed_logins'],
    ['select salt, hash from access'],
  )
  if ((failures![0]!.total as number) > MAX_FAILURES) return new Response(null, { status: 429 })
  const saved = access![0] as { salt: string; hash: string } | undefined
  if (!saved || !sameHash(await hashOf(password, saved.salt), saved.hash)) return new Response(null, { status: 403 })
  return addDevice(run)
}

/** Changes the password and unlinks the other devices. */
export async function changePassword(request: Request, run: Run): Promise<Response> {
  const device = await deviceOf(request, run)
  if (!device) return new Response(null, { status: 401 })
  const body = await readJson(request)
  if (!validPassword(body?.password)) return new Response(null, { status: 400 })
  const salt = randomBytes(16).toString('hex')
  await run(['update access set salt = $1, hash = $2', [salt, await hashOf(body.password, salt)]], ['delete from devices where token_hash <> $1', [device]])
  return new Response(null, { status: 204 })
}

export async function leave(request: Request, run: Run): Promise<Response> {
  const device = await deviceOf(request, run)
  if (device) await run(['delete from devices where token_hash = $1', [device]])
  return new Response(null, { status: 204 })
}
