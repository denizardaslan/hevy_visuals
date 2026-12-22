import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { convertV4MiniflareOptions, Miniflare } from 'miniflare'
import { chromium } from 'playwright'
import { credentials, startFakeHevy, syntheticAccount } from './fake-hevy.mjs'

const build = '.cloudflare/output/v1/workers/default'
const settings = JSON.parse(readFileSync(build + '/worker.config.json', 'utf8'))
const socket = createServer().listen(0, '127.0.0.1')
await once(socket, 'listening')
const port = socket.address().port
socket.close()
await once(socket, 'close')
const origin = 'http://127.0.0.1:' + port
const account = syntheticAccount()
account.workouts = Array.from({ length: 531 }, (_, i) => ({
  ...account.workouts[i % account.workouts.length], id: 'long-' + i,
}))
const fake = await startFakeHevy(account)
let browser
const usageKey = 'ab'.repeat(32)
const usageAuth = { Authorization: 'Bearer ' + usageKey }
mkdirSync('.local-tools', { recursive: true })
const storage = mkdtempSync('.local-tools/usage-test-')
const options = key => convertV4MiniflareOptions({
  host: '127.0.0.1',
  port,
  resourcePersistencePath: storage,
  workers: [{
    modules: true,
    scriptPath: build + '/bundle/index.js',
    compatibilityDate: settings.compatibilityDate,
    compatibilityFlags: settings.compatibilityFlags,
    additionalUnboundDurableObjects: ['SculptSession', 'SculptUsage'].map(className => ({
      className, useSQLite: true,
    })),
    assets: {
      directory: build + '/assets',
      run_worker_first: settings.assets.runWorkerFirst,
      routerConfig: { has_user_worker: true },
    },
    bindings: {
      SCULPT_ORIGIN: origin,
      HEVY_CLIENT_ID: credentials.clientId,
      HEVY_CLIENT_SECRET: credentials.clientSecret,
      HEVY_AUTHORIZE_URL: process.env.HEVY_AUTHORIZE_URL,
      HEVY_TOKEN_URL: process.env.HEVY_TOKEN_URL,
      HEVY_API_URL: process.env.HEVY_API_URL,
      SCULPT_RETRY_MS: '1',
      SCULPT_USAGE_READ_KEY: key,
    },
  }],
})
let mf = new Miniflare(options(usageKey))

try {
  await mf.ready
  const get = (path, options) => fetch(origin + path, { redirect: 'manual', ...options })
  const totals = async () => {
    const response = await get('/api/usage', { headers: usageAuth })
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('Cache-Control'), 'no-store')
    return response.json()
  }
  const assertTotals = async expected => {
    for (let i = 0; i < 30; i++) {
      const actual = await totals()
      if (Object.keys(actual).length === 2 && Object.entries(expected).every(([k, v]) => actual[k] === v)) return
      await new Promise(resolve => setTimeout(resolve, 100))
    }
    assert.deepEqual(await totals(), expected)
  }
  assert.equal((await get('/api/usage')).status, 404)
  assert.equal((await get('/api/usage', { headers: { Authorization: 'Bearer ' + 'cd'.repeat(32) } })).status, 404)
  assert.deepEqual(await totals(), { replayOpens: 0, hevyConnections: 0 })
  assert.equal((await get('/api/usage', { method: 'POST' })).status, 405)
  for (const headers of [{ 'Sec-GPC': '1' }, { Cookie: '__Host-sculpt_usage=off' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
    assert.equal((await get('/api/session', { headers })).status, 200)
  }
  const writes = await Promise.all(Array.from({ length: 8 }, () => get('/api/session')))
  assert.deepEqual(writes.map(response => response.status), Array(8).fill(200))
  await assertTotals({ replayOpens: 8, hevyConnections: 0 })
  const demo = await get('/')
  assert.equal(demo.status, 200)
  assert.match(demo.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/)
  assert.match(await demo.text(), /href="https:\/\/sculpt\.denizaa\.com\/privacy"/)
  for (const path of ['/', '/privacy', '/credits'])
    assert.match((await get(path)).headers.get('Cache-Control'), /no-transform/)
  assert.match(await (await get('/credits')).text(), /CC BY-SA 4\.0/)
  assert.equal((await get('/share.png')).headers.get('Content-Type'), 'image/png')
  const privacy = await get('/privacy')
  assert.equal(privacy.status, 200)
  assert.equal(privacy.headers.get('Set-Cookie'), null)
  assert.match(await privacy.text(), /Global Privacy Control/)
  for (const path of ['/figure.bin', '/vendor/three.module.min.js']) assert.equal((await get(path)).status, 200)
  assert.equal((await get('/.env')).status, 404)
  const anonymous = await get('/api/history')
  assert.equal(anonymous.status, 401, await anonymous.text())

  const start = await get('/connect')
  assert.equal(start.status, 302)
  const setCookie = start.headers.get('Set-Cookie')
  assert.match(setCookie, /^__Host-sculpt_session=.*; Path=\/; Secure; HttpOnly; SameSite=Lax$/)
  const headers = { Cookie: setCookie.split(';')[0] }
  const auth = new URL(start.headers.get('Location'))
  const callback = auth.searchParams.get('redirect_uri')
  assert.equal(callback, origin + '/api/auth/callback/hevy')
  const state = auth.searchParams.get('state')
  const finish = new URL(callback)
  finish.searchParams.set('code', 'good')
  finish.searchParams.set('state', state.replace(/^./, state.startsWith('0') ? '1' : '0'))
  assert.equal((await get(finish.pathname + finish.search, { headers })).headers.get('Location'), '/?connect=invalid')
  finish.searchParams.set('state', state)
  const returned = await get(finish.pathname + finish.search, { headers })
  assert.equal(returned.status, 302)
  assert.equal(returned.headers.get('Location'), '/')
  assert.equal((await get(finish.pathname + finish.search, { headers })).headers.get('Location'), '/?connect=invalid')

  assert.equal((await get('/api/auth/callback/hevy?code=good&state=x')).headers.get('Location'), '/?connect=invalid')
  const status = async () => (await get('/api/session', { headers: { ...headers, 'Sec-GPC': '1' } })).json()
  const { tag } = await status()
  assert.match(tag, /^[\da-f]{32}$/)
  assert.equal((await status()).tag, tag)
  fake.limited = true
  fake.requests = 0
  const busy = await get('/api/history', { headers })
  fake.limited = false
  assert.equal(busy.status, 503)
  assert.equal((await busy.json()).status, 'busy')
  assert.equal(fake.requests, 3)

  // Expire the provider token to exercise refresh once across concurrent page requests.
  fake.access.clear()
  const replay = await get('/api/history?tz=Europe/Istanbul', { headers })
  assert.equal(replay.status, 200)
  assert.equal(replay.headers.get('Cache-Control'), 'no-store')
  const data = await replay.json()
  assert.equal(data.summary.workouts, account.workouts.length)
  assert.equal(data.summary.measurementDates, account.measurements.length)
  assert.equal(fake.issued, 2)
  assert.doesNotMatch(JSON.stringify(data), /Secret note|Secret description|access-\d|picture_url/)
  assert.equal((await get('/api/disconnect', { method: 'POST', headers: { ...headers, Origin: 'http://elsewhere.test' } })).status, 403)
  const disconnected = await get('/api/disconnect', { method: 'POST', headers: { ...headers, Origin: origin } })
  assert.equal(disconnected.status, 200)
  assert.match(disconnected.headers.get('Set-Cookie'), /Max-Age=0/)
  assert.equal((await get('/api/history', { headers })).status, 401)
  await assertTotals({ replayOpens: 8, hevyConnections: 1 })

  const declinedStart = await get('/connect')
  const declinedAuth = new URL(declinedStart.headers.get('Location'))
  const declined = await get('/api/auth/callback/hevy?error=access_denied&state=' + declinedAuth.searchParams.get('state'), {
    headers: {
      Cookie: declinedStart.headers.get('Set-Cookie').split(';')[0],
    },
  })
  assert.equal(declined.headers.get('Location'), '/?connect=declined')
  assert.deepEqual(await totals(), { replayOpens: 8, hevyConnections: 1 })

  const privateStart = await get('/connect')
  const privateState = new URL(privateStart.headers.get('Location')).searchParams.get('state')
  const privateReturn = await get('/api/auth/callback/hevy?code=good&state=' + privateState, {
    headers: { Cookie: privateStart.headers.get('Set-Cookie').split(';')[0] + '; __Host-sculpt_usage=off' },
  })
  assert.equal(privateReturn.headers.get('Location'), '/')
  assert.deepEqual(await totals(), { replayOpens: 8, hevyConnections: 1 })

  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  let replayOpens = 8
  let hevyConnections = 1
  for (const viewport of [{ width: 320, height: 680 }, { width: 1280, height: 800 }]) {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
    await page.goto(origin)
    await page.locator('button#play:not(:disabled)').waitFor()
    await assertTotals({ replayOpens: ++replayOpens, hevyConnections })
    assert.deepEqual(await page.context().cookies(), [])
    assert.equal(await page.evaluate(() => document.body.scrollWidth <= innerWidth), true)
    if (process.env.CAPTURES) await page.screenshot({ path: `${process.env.CAPTURES}/usage-replay-${viewport.width}.png` })
    const settings = page.getByRole('button', { name: 'Usage statistics' })
    await settings.click()
    await page.getByText('Usage statistics are on.').waitFor()
    if (process.env.CAPTURES) await page.screenshot({ path: `${process.env.CAPTURES}/usage-dialog-${viewport.width}.png` })
    await page.getByRole('button', { name: 'Close', exact: true }).click()
    await page.getByRole('button', { name: 'Connect with Hevy' }).click()
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await page.getByText('Your Hevy data', { exact: true }).waitFor()
    await assertTotals({ replayOpens: ++replayOpens, hevyConnections: ++hevyConnections })
    // Reloads use the tab's copy. Disconnect removes it.
    const requests = fake.requests
    await page.reload()
    await page.getByText('Your Hevy data', { exact: true }).waitFor()
    await assertTotals({ replayOpens: ++replayOpens, hevyConnections })
    assert.equal(fake.requests, requests)
    await settings.click()
    await page.getByRole('button', { name: 'Turn off' }).click()
    await page.getByText('Usage statistics are off.').waitFor()
    await page.getByRole('button', { name: 'Close', exact: true }).click()
    await page.getByRole('button', { name: 'Disconnect', exact: true }).click()
    await page.getByRole('button', { name: 'Connect with Hevy' }).waitFor()
    await page.locator('button#play:not(:disabled)').waitFor()
    assert.deepEqual(await totals(), { replayOpens, hevyConnections })
    assert.equal(await page.evaluate(() => sessionStorage.length), 0)
    await settings.click()
    await page.getByText('Usage statistics are off.').waitFor()
    await page.getByRole('button', { name: 'Turn on' }).click()
    await page.getByText('Usage statistics are on.').waitFor()
    assert.deepEqual(await page.context().cookies(), [])
    await page.close()
  }
  await mf.dispose()
  mf = new Miniflare(options(''))
  await mf.ready
  assert.equal((await get('/api/usage', { headers: usageAuth })).status, 404)
  assert.equal((await (await get('/api/session')).json()).usage, false)
  await mf.dispose()
  mf = new Miniflare(options(usageKey))
  await mf.ready
  assert.deepEqual(await totals(), { replayOpens, hevyConnections })
  console.log('Cloudflare assets, OAuth, refresh, isolation, disconnect and persistent usage with opt-out passed in workerd and Chromium.')
} finally {
  await browser?.close()
  await mf.dispose()
  rmSync(storage, { recursive: true, force: true })
  fake.server.closeAllConnections()
  await new Promise(resolve => fake.server.close(resolve))
}
