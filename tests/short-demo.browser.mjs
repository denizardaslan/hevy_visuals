// Build with npm run offline -- --short-demo before running this check.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { shortDemo } from '../study/short-demo.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  for (const width of [390, 1100]) {
    const page = await browser.newPage({ viewport: { width, height: 800 }, offline: true })
    const requests = [], errors = []
    page.on('request', req => { if (/^https?:/.test(req.url())) requests.push(req.url()) })
    page.on('pageerror', error => errors.push(error.message))
    const capture = async (name) => {
      if (process.env.CAPTURES)
        await page.screenshot({ path: `${process.env.CAPTURES}/short-demo-${width}-${name}.png` })
    }
    await page.goto(new URL('../Sculpt-Short-Demo.html', import.meta.url).href)
    await page.locator('#play:enabled').waitFor()
    assert.ok(await page.locator('#source').isHidden())
    assert.equal(await page.locator('input[type=file]').count(), 0)
    await page.getByRole('button', { name: 'Play recording' }).click()
    await page.waitForFunction(() => +document.querySelector('#track input').value > .15)
    await page.getByRole('button', { name: 'Pause' }).click()
    const slider = page.locator('#track input')
    const seek = t => slider.evaluate((el, t) => {
      el.value = t
      el.dispatchEvent(new Event('input'))
    }, t)
    for (const flight of shortDemo.flights) {
      await seek(flight.at + flight.life * .46)
      const active = page.locator('#medals .medal:visible')
      assert.equal(await active.count(), 1)
      assert.equal(await active.locator('span').textContent(), flight.label)
      const bounds = await active.boundingBox()
      assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width)
      if (flight.id === 1) await capture('medal')
    }
    await seek(10)
    assert.equal(await page.locator('#medals .medal:visible').count(), 0)
    assert.equal(await page.locator('h1').textContent(), 'Left upper arm')
    await seek(14)
    assert.equal(await page.locator('#final').textContent(), 'After 34.5 cm')
    await seek(20)
    assert.equal(await page.locator('h1').textContent(), 'Waist')
    assert.equal(await page.locator('#final').textContent(), 'After 83 cm')
    await seek(22)
    await page.waitForSelector('#totals[data-complete=true]')
    assert.deepEqual(await page.locator('#totals b').allTextContents(), ['10', '112', '8h', '5'])
    assert.ok(await page.locator('#totals .rim').first().evaluate(el => el.getAnimations().length > 0))
    await capture('totals')
    await page.getByRole('button', { name: 'Replay' }).click()
    assert.ok(+(await slider.inputValue()) < 2)
    await page.getByRole('button', { name: 'Pause' }).click()
    await seek(16)
    await seek(2)
    assert.ok(await page.locator('#reading').isHidden())
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await seek(22)
    assert.equal(await page.locator('#totals .rim').first().evaluate(el => el.getAnimations().length), 0)
    assert.deepEqual(requests, [])
    assert.deepEqual(errors, [])
    await page.close()
    console.log(`Short demo passed offline at ${width}px.`)
  }
} finally {
  await browser.close()
}
