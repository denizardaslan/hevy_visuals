import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers'
import { createReader, exchange, HevyError, hevyEndpoints, readHistory, refresh } from '../server/hevy.mjs'
import { normalize } from '../server/normalize.mjs'
import { usageAllowed, recordUsage, usageEnabled, usageRequest } from './usage.mjs'

export { SculptUsage } from './usage.mjs'

const callbackPath = '/api/auth/callback/hevy'
const cookieName = '__Host-sculpt_session'
const stateLife = 10 * 60 * 1000
const idleLife = 2 * 60 * 60 * 1000
const pagesPerCall = 16
const cookiePattern = /(?:^|;\s*)__Host-sculpt_session=([\da-f]{64})(?:;|$)/
const apiHeaders = {
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
}

function config(env) {
  return {
    clientId: env.HEVY_CLIENT_ID,
    clientSecret: env.HEVY_CLIENT_SECRET,
    redirectUri: env.SCULPT_ORIGIN + callbackPath,
    endpoints: hevyEndpoints(env),
  }
}

function text(status, body = '') {
  return new Response(body, { status, headers: apiHeaders })
}

function json(status, data, cookie) {
  const headers = new Headers(apiHeaders)
  if (cookie) headers.set('Set-Cookie', cookie)
  return Response.json(data, { status, headers })
}

function redirect(location, cookie) {
  const headers = new Headers({ ...apiHeaders, Location: location })
  if (cookie) headers.set('Set-Cookie', cookie)
  return new Response(null, { status: 302, headers })
}

function sessionCookie(id) {
  return `${cookieName}=${id}; Path=/; Secure; HttpOnly; SameSite=Lax` + (id ? '' : '; Max-Age=0')
}

function randomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('')
}

export default {
  async fetch(request, env, ctx) {
    try {
      return await route(request, env, ctx)
    } catch {
      // Storage or quota failures. The public demo needs none of these routes.
      const { pathname } = new URL(request.url)
      return pathname === '/connect' || pathname === callbackPath
        ? redirect('/?connect=failed')
        : json(503, { error: 'unavailable', status: 'retry' })
    }
  },
}

async function route(request, env, ctx) {
  const url = new URL(request.url)
  if (url.origin !== env.SCULPT_ORIGIN) return text(421, 'Unknown origin')
  if (url.pathname === '/api/usage') return usageRequest(request, env, ctx)
  const mode = env.HEVY_CLIENT_ID && env.HEVY_CLIENT_SECRET ? 'oauth' : null
  const id = cookiePattern.exec(request.headers.get('Cookie') ?? '')?.[1]
  const sessions = ctx.exports.SculptSession
  const session = id && sessions.getByName(id)

  if (request.method === 'POST' && url.pathname === '/api/disconnect') {
    if (request.headers.get('Origin') !== url.origin) return text(403, 'Bad origin')
    await session?.disconnect()
    return json(200, { connected: false }, sessionCookie(''))
  }
  if (request.method !== 'GET') return text(405)
  if (url.pathname === '/api/session') {
    const enabled = usageEnabled(env)
    if (enabled && usageAllowed(request) && request.headers.get('Sec-Fetch-Site') !== 'cross-site') {
      ctx.waitUntil(recordUsage(ctx, 'replayOpens').catch(() => {}))
    }
    return json(200, {
      mode, connected: false, ...(mode && await session?.status()), usage: enabled,
    })
  }
  if (url.pathname === '/connect' && mode) {
    if (request.headers.get('Sec-Fetch-Site') === 'cross-site') return text(403, 'Bad origin')
    await session?.disconnect()
    const next = randomId()
    const location = await sessions.getByName(next).start()
    return redirect(location, sessionCookie(next))
  }
  if (url.pathname === callbackPath && mode) {
    if (!session) return redirect('/?connect=invalid')
    const codes = url.searchParams.getAll('code')
    const code = !url.searchParams.has('error') && codes.length === 1 ? codes[0] : null
    const result = await session.finish(url.searchParams.get('state'), code)
    if (result === 'invalid') return redirect('/?connect=invalid')
    if (result === 'connected' && usageEnabled(env) && usageAllowed(request)) {
      ctx.waitUntil(recordUsage(ctx, 'hevyConnections').catch(() => {}))
    }
    return result === 'connected'
      ? redirect('/')
      : redirect('/?connect=' + result, sessionCookie(''))
  }
  if (url.pathname === '/api/history') {
    if (!mode || !session) return json(401, { error: 'not_connected' })
    if (url.searchParams.has('recording'))
      return await session.connected() ? json(404, { status: 'recording' }) : json(401, { error: 'not_connected' })
    return session.history(url.searchParams.get('tz') ?? 'UTC')
  }
  return text(404, 'Not found')
}

// Workers Free allows 50 upstream requests per call and 32 chained calls per
// request. Sixteen pages with three attempts stay within 50, and long histories
// fit in few calls. Pages stay unparsed here to keep this call's CPU time low.
export class HevyPages extends WorkerEntrypoint {
  async read(path, pageSize, first, last, token) {
    try {
      const reader = createReader(async () => ({ Authorization: 'Bearer ' + token }), null, {
        api: hevyEndpoints(this.env).api,
        retryMs: Number(this.env.SCULPT_RETRY_MS) || 1000,
        raw: true,
      })
      return { pages: await reader.pages(path, pageSize, first, last) }
    } catch (error) {
      return { status: error instanceof HevyError ? error.status : 502 }
    }
  }
}

export class SculptSession extends DurableObject {
  get session() {
    const data = this.ctx.storage.kv.get('session')
    if (data?.expires > Date.now()) return data
    if (data) this.ctx.storage.kv.delete('session')
    return null
  }

  async start() {
    const state = randomId()
    const expires = Date.now() + stateLife
    await this.ctx.storage.setAlarm(expires)
    this.ctx.storage.kv.put('session', { state, expires })
    const { endpoints, clientId, redirectUri } = config(this.env)
    const query = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, state })
    return endpoints.authorize + '?' + query
  }

  async finish(given, code) {
    const data = this.session
    if (!data?.state || !/^[\da-f]{64}$/.test(given ?? '')) return 'invalid'
    const encoder = new TextEncoder()
    if (!crypto.subtle.timingSafeEqual(encoder.encode(data.state), encoder.encode(given))) return 'invalid'

    // Consume state before contacting Hevy. A concurrent callback cannot
    // exchange the same code, and disconnect can clear this pending exchange.
    this.ctx.storage.kv.put('session', { exchanging: true, expires: data.expires })
    if (!code) {
      await this.disconnect()
      return 'declined'
    }
    try {
      const tokens = await exchange(config(this.env), code)
      if (!this.session?.exchanging) return 'invalid'
      this.ctx.storage.kv.put('session', { tokens, tag: randomId().slice(0, 32), expires: Date.now() + idleLife })
      return 'connected'
    } catch {
      await this.disconnect()
      return 'failed'
    }
  }

  connected() {
    const data = this.session
    if (!data?.tokens) return false
    const now = Date.now()
    // A touch at most once a minute limits SQLite writes on repeated probes.
    if (data.expires - now < idleLife - 60000)
      this.ctx.storage.kv.put('session', { ...data, expires: now + idleLife })
    return true
  }

  // The tag lets a tab recognise its own saved replay. It grants no access.
  status() {
    return this.connected() ? { connected: true, tag: this.session.tag } : { connected: false }
  }

  async disconnect() {
    this.ctx.storage.kv.delete('session')
    await this.ctx.storage.deleteAlarm()
  }

  async alarm() {
    const data = this.session
    if (data) await this.ctx.storage.setAlarm(data.expires)
  }

  async access(previous) {
    const data = this.session
    if (!data?.tokens) throw new HevyError(401, 'Not connected')
    if (previous === undefined ? data.tokens.expires > Date.now() + 60000 : data.tokens.access !== previous)
      return data.tokens.access
    if (!data.tokens.refresh) throw new HevyError(401, 'Session expired')
    this.refreshing ??= this.renew(data.tokens.refresh).finally(() => { this.refreshing = null })
    return this.refreshing
  }

  async renew(token) {
    try {
      const tokens = await refresh(config(this.env), token)
      const data = this.session
      if (!data?.tokens) throw new HevyError(401, 'Not connected')
      this.ctx.storage.kv.put('session', { ...data, tokens })
      return tokens.access
    } catch {
      await this.disconnect()
      throw new HevyError(401, 'Session expired')
    }
  }

  async history(zone) {
    if (!this.connected()) return json(401, { error: 'not_connected' })
    try {
      const transport = this.ctx.exports.HevyPages
      const rows = await readHistory(async (...query) => {
        const access = await this.access()
        let result = await transport.read(...query, access)
        if (result.status === 401) result = await transport.read(...query, await this.access(access))
        if (result.status) throw new HevyError(result.status, 'Hevy request failed')
        return result.pages.map(page => JSON.parse(page))
      }, pagesPerCall)
      if (!this.session?.tokens) return json(401, { error: 'not_connected' })
      return json(200, normalize(rows, zone))
    } catch (error) {
      if (error.status === 401) {
        await this.disconnect()
        return json(401, { error: 'expired' }, sessionCookie(''))
      }
      if (error.status === 429) return json(503, { error: 'unavailable', status: 'busy' })
      return json(502, { error: 'unavailable', status: error.status === 403 ? 'permission' : 'retry' })
    }
  }
}
