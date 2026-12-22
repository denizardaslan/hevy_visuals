// Browser check of the account flow against the local fake of Hevy.
// Synthetic records only. Set CAPTURES to a folder to keep screenshots.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { startFakeHevy, startSculpt, longerAccount } from './fake-hevy.mjs'

const fake = await startFakeHevy(longerAccount())
const { app, origin } = await startSculpt({
  recording: fileURLToPath(new URL('./recording-fixture.json', import.meta.url)),
})
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})

async function open(viewport, path = '/', options = {}) {
  const context = await browser.newContext({ viewport, ...options })
  const page = await context.newPage()
  page.setDefaultTimeout(60000)
  page.errors = []
  page.on('pageerror', (error) => page.errors.push(error.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') page.errors.push(msg.text())
  })
  await page.goto(origin + path)
  return page
}
const text = (page, selector) => page.locator(selector).textContent()
const capture = (page, viewport, name) =>
  process.env.CAPTURES &&
  page.screenshot({ path: `${process.env.CAPTURES}/account-${viewport.width}-${name}.png` })
async function connect(page) {
  await page.click('#account')
  await page.waitForSelector('#consent[open]')
  // The page is already at '/', so wait for the callback, not the URL.
  const back = page.waitForResponse((r) => r.url().includes('/api/auth/callback/hevy'))
  await page.click('#consent .primary')
  await back
  await page.waitForURL((url) => url.pathname === '/')
  await page.waitForLoadState('domcontentloaded')
}
const seek = (page, t) =>
  page.locator('input').evaluate((el, t) => {
    el.value = t
    el.dispatchEvent(new Event('input'))
  }, t)

try {
  for (const viewport of [
    { width: 320, height: 680 },
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    const page = await open(viewport)
    await page.waitForSelector('#play:enabled')
    assert.ok(await page.locator('#source').isHidden())
    assert.equal(await text(page, '#account'), 'Connect with Hevy')
    assert.equal(await page.locator('header #account.connect').count(), 1)
    assert.equal(await page.getAttribute('#play', 'aria-label'), 'Pause')
    const fits = () =>
      page.evaluate(() => {
        const header = document.querySelector('header').getBoundingClientRect()
        const button = document.querySelector('#account').getBoundingClientRect()
        return button.right <= header.right + 0.5 && button.left >= header.left
      })
    assert.equal(await fits(), true, 'opening buttons fit')
    assert.ok(await page.isHidden('#recording'))
    await capture(page, viewport, 'demo')

    await page.click('#account')
    await page.waitForSelector('#consent[open]')
    await capture(page, viewport, 'consent')
    // Cancel stays on the demo.
    await page.click('#consent button[value=cancel]')
    assert.equal(page.url(), origin + '/')
    await connect(page)
    await page.waitForSelector('#play:enabled')
    assert.equal(await text(page, '#source'), 'Your Hevy data · Private')
    assert.ok(await page.locator('#source').isVisible())
    assert.equal(await text(page, '#account'), 'Disconnect')
    assert.equal(await page.locator('#notice').isHidden(), true, 'loading note cleared')
    assert.equal(await fits(), true, 'header fits when connected')
    assert.equal(
      await page.evaluate(
        () => document.body.scrollWidth <= innerWidth && document.body.scrollHeight <= innerHeight,
      ),
      true,
      'no overflow',
    )
    const end = +(await page.locator('input').getAttribute('max'))
    // Short personal replay plus three comparisons.
    assert.equal(end, 68)
    assert.equal(await page.locator('#heat-jump, #sample').count(), 0)
    assert.equal(await page.locator('#track i').count(), 3 + 3, 'three check-ins and three comparisons')
    await capture(page, viewport, 'start')
    await seek(page, 9)
    await page.waitForTimeout(300)
    assert.match(await text(page, 'h1'), /2025/)
    await capture(page, viewport, 'training')
    await seek(page, end - 3)
    await page.waitForTimeout(300)
    assert.equal(await page.locator('#reading').isVisible(), true)
    assert.ok(await page.isHidden('#totals'))
    await capture(page, viewport, 'comparison')
    await seek(page, end)
    await page.waitForTimeout(300)
    assert.equal(await text(page, 'h1'), 'Training summary')
    assert.ok(await page.isVisible('#totals'))
    await page.waitForSelector('#totals[data-complete=true]')
    assert.equal(await page.textContent('#totals .total:last-of-type span'), 'Active weeks')
    assert.deepEqual(await page.locator('#totals b').allTextContents(), ['136', '1,086', '134h', '40'])
    assert.equal(await page.locator('#compare').isVisible(), true)
    await capture(page, viewport, 'end')
    await page.press('#compare', 'Enter')
    assert.ok(await page.isHidden('#totals'))
    assert.equal(await text(page, 'h1'), 'First readings')
    await page.press('#compare', 'Enter')
    assert.ok(await page.isVisible('#totals'))

    // Play briefly from the start, then pause.
    await seek(page, 0)
    await page.click('#play')
    await page.waitForTimeout(1500)
    await page.click('#play')
    assert.ok(+(await page.locator('input').inputValue()) > 0, 'playback advanced')

    // The demo is still available and labelled while connected.
    await page.goto(origin + '/?demo')
    await page.waitForSelector('#play:enabled')
    assert.ok(await page.locator('#source').isHidden())
    assert.equal(await text(page, '#account'), 'Show mine')
    await page.goto(origin + '/')
    await page.waitForSelector('#play:enabled')
    await Promise.all([page.waitForNavigation(), page.click('#account')])
    await page.waitForSelector('#play:enabled')
    assert.equal(await text(page, '#account'), 'Connect with Hevy')
    assert.ok(await page.locator('#source').isHidden())
    assert.deepEqual(page.errors, [])
    await page.context().close()
  }

  const phone = { width: 390, height: 844 }
  async function scenario(name, setup, title, retry) {
    const page = await open(phone)
    await page.waitForSelector('#play:enabled')
    setup()
    await connect(page)
    await page.waitForSelector('#notice:not([hidden])')
    await page.waitForFunction((t) => document.querySelector('h1').textContent === t, title)
    assert.equal(await page.locator('#play').isDisabled(), true, name)
    assert.equal(await page.locator('#retry').isVisible(), retry, name)
    assert.equal(await page.locator('#watch').isVisible(), true, name)
    await capture(page, phone, name)
    assert.deepEqual(page.errors.filter((e) => !/50[23]/.test(e)), [], name)
    await page.context().close()
  }
  const full = fake.account
  await scenario('empty', () => (fake.account = { workouts: [], measurements: [], templates: [] }), 'Nothing to replay yet', false)
  fake.account = full
  await scenario('error', () => (fake.failWorkouts = 1000), 'Couldn’t load your history', true)
  fake.failWorkouts = 0
  await scenario('busy', () => (fake.limited = true), 'Sculpt is busy right now', true)
  fake.limited = false
  await scenario('declined', () => (fake.decline = true), 'Hevy access was declined', true)
  fake.decline = false

  const stale = await open(phone, '/api/auth/callback/hevy?code=good&state=old')
  await stale.waitForSelector('#notice:not([hidden])')
  assert.equal(await text(stale, 'h1'), 'That sign-in link expired')
  await stale.click('#retry')
  await stale.waitForSelector('#consent[open]')
  await stale.context().close()

  // Reduced motion with personal data keeps the front view and still plays.
  const still = await open(phone, '/', { reducedMotion: 'reduce' })
  await still.waitForSelector('#play:enabled')
  await connect(still)
  await still.waitForSelector('#play:enabled')
  assert.equal(await text(still, '#source'), 'Your Hevy data · Private')
  await seek(still, 20)
  await still.waitForTimeout(300)
  await capture(still, phone, 'reduced')
  await seek(still, 68)
  assert.ok(await still.isVisible('#totals'))
  assert.equal(await still.locator('#totals').evaluate(el => el.getAnimations({ subtree: true }).length), 0)
  assert.deepEqual(still.errors, [])

  await still.click('#recording')
  await still.waitForSelector('#play:enabled')
  assert.equal(await text(still, '#source'), 'Real workouts · Fictional follow-up')
  const [download] = await Promise.all([still.waitForEvent('download'), still.click('#download-recording')])
  const transfer = await open(phone, '/?recording-file', { reducedMotion: 'reduce' })
  assert.equal((await transfer.request.get(origin + '/api/history?recording=1')).status(), 401)
  const [chooser] = await Promise.all([
    transfer.waitForEvent('filechooser'),
    transfer.getByRole('button', { name: 'Choose recording file' }).click(),
  ])
  await chooser.setFiles(await download.path())
  await transfer.waitForSelector('#play:enabled')
  assert.equal(await text(transfer, '#source'), 'Real workouts · Fictional follow-up')
  assert.ok(await transfer.isHidden('#account'))
  const recordingEnd = +(await transfer.locator('input').getAttribute('max'))
  assert.ok(recordingEnd <= 28)
  await seek(transfer, recordingEnd - 8.5)
  assert.equal(await text(transfer, '#initial'), 'Baseline 31 cm')
  assert.equal(await text(transfer, '#final'), 'Fictional 34 cm')
  await capture(transfer, phone, 'recording')
  await seek(transfer, recordingEnd)
  assert.ok(await transfer.isVisible('#totals'))
  await seek(transfer, 10)
  assert.ok(await transfer.isHidden('#totals'))
  assert.deepEqual(transfer.errors, [])

  // The offline file has no server: demo only, no account button.
  const { pathToFileURL } = await import('node:url')
  const file = pathToFileURL(new URL('../Sculpt.html', import.meta.url).pathname).href
  const offline = await browser.newPage({ viewport: phone })
  offline.setDefaultTimeout(60000)
  await offline.goto(file)
  await offline.waitForSelector('#play:enabled')
  await offline.getByRole('button', { name: 'Try demo' }).click()
  await offline.waitForSelector('#play:enabled')
  assert.ok(await offline.locator('#source').isHidden())
  assert.equal(await offline.locator('#account').isHidden(), true)
  await seek(offline, 150)
  assert.ok(await offline.isVisible('#totals'))
  await offline.waitForSelector('#totals[data-complete=true]')
  assert.deepEqual(await offline.locator('#totals b').allTextContents(), ['221', '2,543', '195h', '96'])
  console.log('Account browser checks passed.')
} finally {
  await browser.close()
  app.close()
  fake.server.close()
}
