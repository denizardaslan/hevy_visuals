// End-to-end account flow against a local fake of Hevy's OAuth and API.
// All records are synthetic. No network access or real credentials.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { request } from 'node:http'
import { fileURLToPath } from 'node:url'
import { startFakeHevy, startSculpt } from './fake-hevy.mjs'

let fake, app, origin, port, logs
before(async () => {
  fake = await startFakeHevy()
  logs = []
  for (const method of ['log', 'error', 'warn'])
    console[method] = (...args) => logs.push(args.join(' '))
  ;({ app, origin, port } = await startSculpt({
    recording: fileURLToPath(new URL('./recording-fixture.json', import.meta.url)),
  }))
})
after(() => {
  app.close()
  fake.server.close()
})

// A minimal browser: one cookie jar, no automatic redirects.
function browser() {
  let cookie = ''
  return async (path, options = {}) => {
    const res = await fetch(origin + path, {
      redirect: 'manual',
      ...options,
      headers: { ...(cookie && { cookie }), ...options.headers },
    })
    const set = res.headers.get('set-cookie')
    if (set) cookie = set.includes('Max-Age=0') ? '' : set.split(';')[0]
    return res
  }
}
async function connect(get, code = 'good') {
  const start = await get('/connect')
  assert.equal(start.status, 302)
  const target = new URL(start.headers.get('location'))
  const state = target.searchParams.get('state')
  return get(`/api/auth/callback/hevy?code=${code}&state=${state}`)
}

test('the page reports oauth and refuses history before connecting', async () => {
  const get = browser()
  assert.deepEqual(await (await get('/api/session')).json(), { mode: 'oauth', connected: false })
  assert.equal((await get('/api/history')).status, 401)
  assert.equal((await get('/api/history?recording=1')).status, 401)
  assert.equal((await get('/api/recording-home')).status, 404)
})

test('connect sends only the public parameters to Hevy and sets a safe cookie', async () => {
  const get = browser()
  const res = await get('/connect')
  const target = new URL(res.headers.get('location'))
  assert.equal(target.pathname, '/oauth/authorize')
  assert.deepEqual([...target.searchParams.keys()].sort(), ['client_id', 'redirect_uri', 'state'])
  assert.equal(target.searchParams.get('redirect_uri'), origin + '/api/auth/callback/hevy')
  assert.ok(target.searchParams.get('state').length >= 43)
  assert.ok(!res.headers.get('location').includes('secret-x'))
  assert.match(res.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/)
})

test('a wrong or reused state is rejected', async () => {
  const get = browser()
  const start = await get('/connect')
  const state = new URL(start.headers.get('location')).searchParams.get('state')
  const rejected = async (get, state) => {
    const res = await get(`/api/auth/callback/hevy?code=good&state=${state}`)
    assert.equal(res.headers.get('location'), '/?connect=invalid')
    assert.equal((await (await get('/api/session')).json()).connected, false)
  }
  await rejected(get, 'forged')
  // The failed attempt consumed the state and the session.
  await rejected(get, state)
  // A different browser cannot finish someone else's sign-in.
  const other = browser()
  await other('/connect')
  await rejected(other, state)
})

test('a declined consent returns to the page with a message', async () => {
  const get = browser()
  const start = await get('/connect')
  const state = new URL(start.headers.get('location')).searchParams.get('state')
  const res = await get(`/api/auth/callback/hevy?error=access_denied&state=${state}`)
  assert.equal(res.headers.get('location'), '/?connect=declined')
  assert.equal((await (await get('/api/session')).json()).connected, false)
})

test('a failed token exchange returns to the page with a message', async () => {
  const get = browser()
  const res = await connect(get, 'expired-code')
  assert.equal(res.headers.get('location'), '/?connect=failed')
})

test('a connected browser receives only player fields, isolated per session', async () => {
  const get = browser()
  const res = await connect(get)
  assert.equal(res.headers.get('location'), '/')
  assert.equal((await (await get('/api/session')).json()).connected, true)
  const reply = await get('/api/history?tz=Europe/Istanbul')
  assert.equal(reply.headers.get('cache-control'), 'no-store')
  const text = await reply.text()
  const { rows, summary } = JSON.parse(text)
  assert.equal(summary.workouts, 13, 'duplicates across pages are removed')
  assert.equal(summary.measurementDates, 2)
  assert.deepEqual(rows[0], { date: '2025-01-05', readings: { arm: '31', waist: '82' } })
  assert.equal(rows.find((r) => r.lift).date, '2025-01-06')
  for (const secret of ['Secret', 'secret', 'access-', 'refresh-', 'user-x', 'synthetic', 'example.invalid', 'T1', '"w1'])
    assert.equal(text.includes(secret), false, secret)
  // A second browser has no access.
  assert.equal((await browser()('/api/history')).status, 401)
})

test('recording uses a separate dataset and keeps the personal history intact', async () => {
  const get = browser()
  await connect(get)
  assert.equal((await (await get('/api/session')).json()).recording, true)
  const main = await (await get('/api/history')).json()
  const response = await get('/api/history?recording=1')
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const { rows } = await response.json()
  assert.deepEqual(rows.filter((row) => row.readings).map((row) => row.readings), [
    { leftArm: 31, waist: 87 }, { leftArm: 34, waist: 82 },
  ])
  assert.deepEqual(rows.filter((row) => row.lift), main.rows.filter((row) => row.lift))
  assert.deepEqual(await (await get('/api/history')).json(), main)
})

test('an expired access token is refreshed once and the history still loads', async () => {
  const get = browser()
  await connect(get)
  fake.access.clear()
  const before = fake.issued
  const res = await get('/api/history?tz=UTC')
  assert.equal(res.status, 200)
  assert.equal(fake.issued, before + 1, 'one refresh for all parallel pages')
})

test('a failed refresh ends the session', async () => {
  const get = browser()
  await connect(get)
  fake.access.clear()
  fake.refreshes.clear()
  const res = await get('/api/history?tz=UTC')
  assert.equal(res.status, 401)
  assert.deepEqual(await res.json(), { error: 'expired' })
  assert.equal((await (await get('/api/session')).json()).connected, false)
})

test('an API failure offers retry and is not cached', async () => {
  const get = browser()
  await connect(get)
  fake.failWorkouts = 10
  const failed = await get('/api/history?tz=UTC')
  assert.equal(failed.status, 502)
  assert.deepEqual(await failed.json(), { error: 'unavailable', status: 'retry' })
  fake.failWorkouts = 0
  assert.equal((await get('/api/history?tz=UTC')).status, 200)
  // Transient 5xx responses are retried before giving up.
  fake.failWorkouts = 2
  assert.equal((await get('/api/history?tz=Asia/Tokyo')).status, 200)
})

test('a rate limit stops the load without retries and reports busy', async () => {
  const get = browser()
  await connect(get)
  fake.limited = true
  fake.requests = 0
  const res = await get('/api/history?tz=UTC')
  fake.limited = false
  assert.equal(res.status, 503)
  assert.deepEqual(await res.json(), { error: 'unavailable', status: 'busy' })
  assert.equal(fake.requests, 3, 'one request per collection')
  assert.equal((await get('/api/history?tz=UTC')).status, 200)
})

test('each connection has its own tag for the saved replay', async () => {
  const get = browser()
  const tag = async () => (await (await get('/api/session')).json()).tag
  assert.equal(await tag(), undefined)
  await connect(get)
  const first = await tag()
  assert.match(first, /^[\da-f]{32}$/)
  assert.equal(await tag(), first)
  await connect(get)
  assert.notEqual(await tag(), first)
})

test('a missing permission is reported as such', async () => {
  const get = browser()
  await connect(get)
  fake.forbidden = true
  const res = await get('/api/history?tz=UTC')
  fake.forbidden = false
  assert.deepEqual(await res.json(), { error: 'unavailable', status: 'permission' })
})

test('disconnect requires the page origin and clears the session', async () => {
  const get = browser()
  await connect(get)
  assert.equal((await get('/api/disconnect', { method: 'POST' })).status, 403)
  assert.equal((await get('/api/disconnect', { method: 'POST', headers: { origin: 'https://evil.example' } })).status, 403)
  const sessions = app.sessions.size
  const res = await get('/api/disconnect', { method: 'POST', headers: { origin } })
  assert.equal(res.status, 200)
  assert.match(res.headers.get('set-cookie'), /Max-Age=0/)
  assert.equal(app.sessions.size, sessions - 1)
  assert.equal((await get('/api/history')).status, 401)
  assert.equal((await get('/api/history?recording=1')).status, 401)
})

function raw(path, host) {
  return new Promise((resolve, reject) => {
    request({ host: '127.0.0.1', port, path, headers: { host } }, (res) => {
      res.resume()
      resolve(res)
    })
      .on('error', reject)
      .end()
  })
}

test('unknown hosts are refused and loopback aliases move to the registered origin', async () => {
  assert.equal((await raw('/', 'evil.example')).statusCode, 421)
  const moved = await raw('/connect', '127.0.0.1:' + port)
  assert.equal(moved.statusCode, 302)
  assert.equal(moved.headers.location, origin + '/connect')
})

test('static files are served with a policy and nothing outside study/', async () => {
  const get = browser()
  const page = await get('/')
  assert.equal(page.status, 200)
  assert.match(page.headers.get('content-security-policy'), /default-src 'self'/)
  assert.match(await page.text(), /Connect Hevy/)
  for (const path of ['/../.env', '/%2e%2e/.env', '/..%2f.env', '/.gitignore', '/%2e%2e/package.json'])
    assert.equal((await raw(path, 'localhost:' + port)).statusCode, 404, path)
})

test('logs never contain tokens, secrets or personal values', () => {
  const text = logs.join('\n')
  for (const secret of ['access-', 'refresh-', 'secret-x', 'Secret', 'user-x', 'good'])
    assert.equal(text.includes(secret), false, secret)
})
