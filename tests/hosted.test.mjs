import assert from 'node:assert/strict'
import { once } from 'node:events'
import { request } from 'node:http'
import { after, before, test } from 'node:test'
import { credentials, startFakeHevy } from './fake-hevy.mjs'

const origin = 'https://sculpt-test.example'
const callback = '/api/auth/callback/hevy'
const settings = {
  SCULPT_HOSTED_TEST: '1',
  SCULPT_PUBLIC_ORIGIN: origin,
  SCULPT_TEST_PASSWORD: 'synthetic-password',
}
let fake, createApp, readConfig
before(async () => {
  fake = await startFakeHevy()
  ;({ createApp, readConfig } = await import('../server/index.mjs'))
})
after(() => new Promise((resolve) => fake.server.close(resolve)))

test('hosted mode fails closed and ignores local credentials', () => {
  const config = readConfig(settings)
  assert.equal(config.mode, null)
  assert.equal(config.recording, undefined)
  assert.equal(config.bind, '0.0.0.0')
  assert.equal(config.redirectUri, origin + callback)
  assert.throws(() => readConfig({ ...settings, SCULPT_PUBLIC_ORIGIN: 'http://sculpt-test.example' }), /HTTPS origin/)
  assert.throws(() => readConfig({ ...settings, SCULPT_TEST_PASSWORD: '' }), /SCULPT_TEST_PASSWORD/)
  assert.throws(() => readConfig({ ...settings, HEVY_API_KEY: 'synthetic-key' }), /per-user OAuth/)
  assert.throws(() => readConfig({ ...settings, HEVY_CLIENT_ID: credentials.clientId }), /both Hevy OAuth credentials/)
  assert.throws(() => readConfig({ ...settings, HEVY_REDIRECT_URI: 'http://localhost:3000' + callback }), /hosted callback/)
})

async function checkHostedFlow(publicTest) {
  const app = createApp(readConfig({
    ...settings,
    ...(publicTest && { SCULPT_TEST_ACCESS: 'public', SCULPT_TEST_PASSWORD: '' }),
    HEVY_CLIENT_ID: credentials.clientId,
    HEVY_CLIENT_SECRET: credentials.clientSecret,
  })).listen(0, '127.0.0.1')
  await once(app, 'listening')
  const authorization = publicTest ? '' : 'Basic ' + Buffer.from('sculpt:synthetic-password').toString('base64')
  // Model the HTTPS host header at a proxy's HTTP hop to the Node process.
  const get = (path, headers = {}, method = 'GET') => new Promise((resolve, reject) => {
    request({ port: app.address().port, hostname: '127.0.0.1', path, method,
      headers: { host: new URL(origin).host, authorization, ...headers },
    }, (response) => {
      response.resume()
      response.on('end', () => resolve(response))
      response.on('error', reject)
    }).on('error', reject).end()
  })
  try {
    const challenge = await get('/', { authorization: '' })
    assert.equal(challenge.statusCode, publicTest ? 200 : 401)
    if (publicTest) assert.equal(challenge.headers['www-authenticate'], undefined)
    else assert.match(challenge.headers['www-authenticate'], /^Basic /)
    assert.equal((await get('/api/history', { authorization: 'Basic other' })).statusCode, 401)
    assert.equal((await get('/connect', { host: 'localhost:' + app.address().port })).statusCode, 421)
    assert.equal((await get('/')).headers['cache-control'], 'no-store')

    const start = await get('/connect')
    const cookie = start.headers['set-cookie'][0].split(';')[0]
    assert.match(start.headers['set-cookie'][0], /HttpOnly; SameSite=Lax; Secure/)
    const redirect = new URL(start.headers.location)
    assert.equal(redirect.searchParams.get('redirect_uri'), origin + callback)
    const result = await fetch(redirect, { redirect: 'manual' })
    const returnUrl = new URL(result.headers.get('location'))
    const returnPath = returnUrl.pathname + returnUrl.search
    if (!publicTest) assert.equal((await get(returnPath, { cookie, authorization: '' })).statusCode, 401)
    assert.equal((await get(returnPath, { cookie })).headers.location, '/')

    const history = await get('/api/history', { cookie })
    assert.equal(history.statusCode, 200)
    assert.equal(history.headers['cache-control'], 'no-store')
    assert.equal((await get('/api/history')).statusCode, 401)
    assert.equal((await get('/api/history?recording=1', { cookie })).statusCode, 404)
    const logout = await get('/api/disconnect', { cookie, origin }, 'POST')
    assert.match(logout.headers['set-cookie'][0], /Secure; Max-Age=0/)
    assert.equal((await get('/api/history', { cookie })).statusCode, 401)
  } finally {
    await new Promise((resolve) => app.close(resolve))
  }
}

test('private hosted test uses the canonical HTTPS callback and isolates sessions', () => checkHostedFlow(false))
test('public hosted test is open and isolates private OAuth sessions', () => checkHostedFlow(true))
