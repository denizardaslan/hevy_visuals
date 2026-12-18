// Local, private server for the study: serves the player and, when Hevy
// credentials are configured, connects one account per browser session.
// Tokens and personal rows live only in this process's memory.
import { createServer } from 'node:http'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { readFileSync, existsSync } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize as normalizePath, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { endpoints, exchange, refresh, createReader, HevyError } from './hevy.mjs'
import { normalize } from './normalize.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const studyDir = join(root, 'study')
const COOKIE = 'sculpt_session'
const IDLE = 2 * 3600 * 1000
const STATE_LIFE = 10 * 60 * 1000

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '': 'text/plain; charset=utf-8',
}
const security = {
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; " +
    "connect-src 'self'; worker-src 'self' blob:; frame-ancestors 'none'; " +
    "base-uri 'none'; form-action 'self'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Opener-Policy': 'same-origin',
}

export function readConfig(env = process.env) {
  const file = {}
  const path = join(root, '.env')
  if (!env.SCULPT_IGNORE_DOTENV && existsSync(path))
    for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
      const [key, ...rest] = line.split('=')
      if (key.startsWith('HEVY_')) file[key.trim()] = rest.join('=').trim().replace(/^["']|["']$/g, '')
    }
  const get = (key) => env[key] || file[key] || ''
  const config = {
    clientId: get('HEVY_CLIENT_ID'),
    clientSecret: get('HEVY_CLIENT_SECRET'),
    redirectUri: get('HEVY_REDIRECT_URI'),
    apiKey: get('HEVY_API_KEY'),
  }
  config.mode = config.clientId && config.clientSecret && config.redirectUri ? 'oauth' : config.apiKey ? 'key' : null
  if (config.mode === 'oauth') {
    const url = new URL(config.redirectUri)
    if (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname))
      throw Error('HEVY_REDIRECT_URI must be https or loopback')
    config.origin = url.origin
    config.callback = url.pathname
    config.port = Number(url.port) || (url.protocol === 'https:' ? 443 : 80)
  }
  config.port = Number(env.PORT) || config.port || 4173
  config.origin ??= `http://localhost:${config.port}`
  return config
}

export function createApp(config) {
  const sessions = new Map()
  const canonicalHost = new URL(config.origin).host
  const port = new URL(config.origin).port || config.port
  const allowedHosts = new Set([canonicalHost, `localhost:${port}`, `127.0.0.1:${port}`])
  const secure = config.origin.startsWith('https:')

  function send(res, status, body = '', headers = {}) {
    res.writeHead(status, { ...security, ...headers })
    res.end(body)
  }
  function json(res, status, body) {
    send(res, status, JSON.stringify(body), {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    })
  }
  function cookie(res, value, clear = false) {
    res.setHeader(
      'Set-Cookie',
      `${COOKIE}=${clear ? '' : value}; Path=/; HttpOnly; SameSite=Lax` +
        (secure ? '; Secure' : '') +
        (clear ? '; Max-Age=0' : ''),
    )
  }
  function sessionOf(req) {
    const match = (req.headers.cookie ?? '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]{43})`))
    const session = match && sessions.get(match[1])
    if (!session) return null
    if (Date.now() - session.seen > IDLE) {
      sessions.delete(match[1])
      return null
    }
    session.seen = Date.now()
    return session
  }
  function newSession(res) {
    const id = randomBytes(32).toString('base64url')
    const session = { id, seen: Date.now(), history: new Map() }
    sessions.set(id, session)
    cookie(res, id)
    return session
  }
  function end(session) {
    if (session) sessions.delete(session.id)
  }

  // Serialise refreshes: each refresh token is valid exactly once.
  async function accessToken(session, force = false) {
    const tokens = session.tokens
    if (!tokens) throw new HevyError(401, 'Not connected')
    if (!force && tokens.expires - Date.now() > 60000) return tokens.access
    if (!tokens.refresh) throw new HevyError(401, 'Session expired')
    session.refreshing ??= refresh(config, tokens.refresh)
      .then((next) => {
        session.tokens = { ...next, refresh: next.refresh ?? null }
      })
      .catch(() => {
        session.tokens = null
        throw new HevyError(401, 'Session expired')
      })
      .finally(() => (session.refreshing = null))
    await session.refreshing
    return session.tokens.access
  }

  function reader(session) {
    if (session.apiKey) return createReader(async () => ({ 'api-key': config.apiKey }))
    return createReader(
      async () => ({ Authorization: 'Bearer ' + (await accessToken(session)) }),
      () => accessToken(session, true),
    )
  }

  async function history(req, res, session, url) {
    if (!session?.tokens && !session?.apiKey) return json(res, 401, { error: 'not_connected' })
    const zone = url.searchParams.get('tz') ?? 'UTC'
    try {
      if (!session.history.has(zone))
        session.history.set(
          zone,
          reader(session)
            .history()
            .then((raw) => normalize(raw, zone)),
        )
      const data = await session.history.get(zone)
      if (sessions.has(session.id)) json(res, 200, data)
      else json(res, 401, { error: 'not_connected' })
    } catch (error) {
      session.history.delete(zone)
      if (error.status === 401) {
        end(session)
        cookie(res, '', true)
        return json(res, 401, { error: 'expired' })
      }
      const status = error instanceof HevyError ? error.status : 'network'
      console.error('History request failed:', status)
      json(res, 502, { error: 'unavailable', status: error.status === 403 ? 'permission' : 'retry' })
    }
  }

  async function connect(req, res) {
    end(sessionOf(req))
    const session = newSession(res)
    if (config.mode === 'key') {
      session.apiKey = true
      return send(res, 302, '', { Location: '/', 'Cache-Control': 'no-store' })
    }
    session.state = { value: randomBytes(32).toString('base64url'), expires: Date.now() + STATE_LIFE }
    const query = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      state: session.state.value,
    })
    send(res, 302, '', { Location: endpoints.authorize + '?' + query, 'Cache-Control': 'no-store' })
  }

  async function callback(req, res, url) {
    const session = sessionOf(req)
    const state = session?.state
    if (session) session.state = null
    const given = Buffer.from(url.searchParams.get('state') ?? '')
    const valid =
      state &&
      state.expires > Date.now() &&
      given.length === state.value.length &&
      timingSafeEqual(given, Buffer.from(state.value))
    const back = (outcome) => send(res, 302, '', { Location: '/?connect=' + outcome, 'Cache-Control': 'no-store' })
    if (!valid) {
      end(session)
      return send(res, 403, 'This sign-in link is invalid or has expired. Return to Sculpt and connect again.', {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      })
    }
    const code = url.searchParams.getAll('code')
    if (url.searchParams.has('error') || code.length !== 1) {
      end(session)
      cookie(res, '', true)
      return back('declined')
    }
    try {
      session.tokens = await exchange(config, code[0])
      send(res, 302, '', { Location: '/', 'Cache-Control': 'no-store' })
    } catch (error) {
      console.error('Token exchange failed:', error.status ?? 'network')
      end(session)
      cookie(res, '', true)
      back('failed')
    }
  }

  async function file(req, res, pathname) {
    let path
    try {
      path = decodeURIComponent(pathname)
    } catch {
      return send(res, 400)
    }
    if (path.endsWith('/')) path += 'index.html'
    const full = normalizePath(join(studyDir, path))
    if (!full.startsWith(studyDir + sep) || full.split(sep).some((p) => p.startsWith('.')))
      return send(res, 404, 'Not found')
    try {
      if (!(await stat(full)).isFile()) return send(res, 404, 'Not found')
      const body = await readFile(full)
      send(res, 200, req.method === 'HEAD' ? '' : body, {
        'Content-Type': types[extname(full)] ?? 'application/octet-stream',
        'Cache-Control': 'no-cache',
      })
    } catch {
      send(res, 404, 'Not found')
    }
  }

  async function handle(req, res) {
    const host = req.headers.host ?? ''
    if (!allowedHosts.has(host)) return send(res, 421, 'Unknown host')
    const url = new URL(req.url, config.origin)
    // Cookies are per host name: keep OAuth on the registered origin.
    if (config.mode === 'oauth' && host !== canonicalHost && req.method === 'GET')
      return send(res, 302, '', { Location: config.origin + url.pathname + url.search })
    const session = sessionOf(req)
    if (req.method === 'POST') {
      // Cross-site forms cannot end a session.
      if (req.headers.origin !== config.origin) return send(res, 403, 'Bad origin')
      if (url.pathname === '/api/disconnect') {
        end(session)
        cookie(res, '', true)
        return json(res, 200, { connected: false })
      }
      return send(res, 404)
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405)
    if (url.pathname === '/api/session')
      return json(res, 200, {
        mode: config.mode,
        connected: Boolean(session?.tokens || session?.apiKey),
      })
    if (url.pathname === '/connect' && config.mode) return connect(req, res)
    if (config.mode === 'oauth' && url.pathname === config.callback) return callback(req, res, url)
    if (url.pathname === '/api/history') return history(req, res, session, url)
    if (url.pathname.startsWith('/api/')) return send(res, 404)
    return file(req, res, url.pathname)
  }

  const server = createServer((req, res) =>
    handle(req, res).catch((error) => {
      console.error('Request failed:', error.name)
      if (!res.headersSent) send(res, 500)
    }),
  )
  const sweep = setInterval(() => {
    for (const [id, s] of sessions) if (Date.now() - s.seen > IDLE) sessions.delete(id)
  }, 60000)
  sweep.unref()
  server.on('close', () => clearInterval(sweep))
  server.sessions = sessions
  return server
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const config = readConfig()
  createApp(config).listen(config.port, '127.0.0.1', () => {
    const note = {
      oauth: 'Connect Hevy is available.',
      key: 'Connect Hevy uses the personal API key in .env.',
      null: 'Demo only. Add Hevy credentials to .env to connect an account.',
    }[config.mode]
    console.log(`Sculpt: ${config.origin}/  ${note}`)
  })
}
