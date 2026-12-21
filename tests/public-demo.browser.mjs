import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { startSculpt } from './fake-hevy.mjs'

const server = process.env.SCULPT_TEST_ORIGIN ? null : await startSculpt()
const origin = process.env.SCULPT_TEST_ORIGIN || server.origin
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  for (const viewport of [{ width: 320, height: 680 }, { width: 1280, height: 800 }]) {
    const page = await browser.newPage({ viewport })
    const play = page.locator('#play')
    const slider = page.locator('#track input')
    const connect = page.getByRole('button', { name: 'Connect with Hevy' })
    const seek = (time) => slider.evaluate((el, value) => {
      el.value = value
      el.dispatchEvent(new Event('input'))
    }, time)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(origin)
    await page.waitForSelector('#play[aria-label="Pause"]:enabled')
    assert.equal(await page.locator('#start-label').isHidden(), true)
    assert.equal(await slider.getAttribute('max'), '22')
    assert.equal(await connect.evaluate((el) => el.matches('header #account.connect')), true)
    await page.waitForFunction(() => +document.querySelector('#track input').value > 0.4)
    assert.equal(await page.evaluate(() => document.body.scrollWidth <= innerWidth), true)
    if (process.env.CAPTURES) await page.screenshot({ path: `${process.env.CAPTURES}/public-${viewport.width}.png` })

    await connect.click()
    await page.waitForSelector('#consent[open]')
    assert.equal(await play.getAttribute('aria-label'), 'Play')
    await page.getByRole('button', { name: 'Cancel' }).click()
    await seek(20.7)
    assert.equal(await page.locator('h1').textContent(), 'Waist')
    await play.click()
    await page.waitForSelector('#play[aria-label="Replay"]', { timeout: 60000 })
    assert.equal(await page.locator('#totals').isVisible(), true)
    await seek(13)
    assert.equal(await page.locator('h1').textContent(), 'Left upper arm')
    await seek(3)
    assert.equal(await page.locator('#reading').isHidden(), true)
    await seek(22)
    await play.click()
    await page.waitForSelector('#play[aria-label="Pause"]')
    assert.ok(+(await slider.inputValue()) < 4)

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.reload()
    await page.waitForSelector('#play:enabled')
    assert.equal(await play.getAttribute('aria-label'), 'Play')
    assert.equal(await slider.inputValue(), '0')
    assert.deepEqual(errors, [])
    await page.close()
    console.log(`Public autoplay, consent, replay and reduced motion passed at ${viewport.width}px.`)
  }
} finally {
  await browser.close()
  server?.app.close()
}
