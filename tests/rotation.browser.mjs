import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { startSculpt } from './fake-hevy.mjs'
import { frame, turnEnd } from '../study/story.js'

const { app, origin } = await startSculpt()
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  for (const width of [320, 1280]) {
    const touch = width === 320
    const page = await browser.newPage({
      viewport: { width, height: touch ? 680 : 800 }, hasTouch: touch,
    })
    // Observe the angle passed to the real renderer without shipping a test hook.
    await page.route('**/scene.js', async route => {
      const response = await route.fetch()
      const body = (await response.text()).replace('turntable.rotation.y = angle',
        'window.view = { angle, time: state.time }; turntable.rotation.y = angle')
      await route.fulfill({ response, body })
    })
    await page.goto(origin + '/?demo&full')
    await page.waitForSelector('canvas.turnable')
    page.setDefaultTimeout(90000)
    const view = () => page.evaluate(() => window.view)
    const canvas = page.locator('canvas')
    const box = await canvas.boundingBox()
    const x = width / 2, y = Math.round(box.y + box.height / 2)
    const dx = Math.round(Math.min(width, box.height) / 4)
    const cdp = await page.context().newCDPSession(page)
    const finger = (type, x) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: x == null ? [] : [{ x, y }],
    })
    const grab = async () => {
      if (touch) return finger('touchStart', x)
      await page.mouse.move(x, y)
      await page.mouse.down()
    }
    const move = target => touch ? finger('touchMove', target) : page.mouse.move(target, y)
    const release = () => touch ? finger('touchEnd') : page.mouse.up()
    const seek = t => page.locator('input').evaluate((el, t) => {
      el.value = t
      el.dispatchEvent(new Event('input'))
    }, t)
    await seek(20)
    const initial = await view()
    await page.click('#play')
    await grab()
    const start = await view()
    await move(x + dx)
    await page.waitForFunction(a => window.view.angle > a + 1.4, start.angle)
    const held = await view()
    await page.waitForFunction(t => window.view.time > t + 0.4, held.time)
    assert.equal((await view()).angle, held.angle)
    if (process.env.CAPTURES)
      await page.screenshot({ path: process.env.CAPTURES + '/' + width + '-drag.png' })
    await release()
    await page.waitForFunction(a => window.view.angle > a, held.angle)
    await seek(20)
    assert.deepEqual(await view(), initial)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => window.view.angle === 0)
    await grab()
    await move(x - dx)
    await page.waitForFunction(() => window.view.angle < -1.4)
    if (touch) await finger('touchCancel')
    else {
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      await page.mouse.up()
    }
    assert.equal(await canvas.evaluate(el => el.matches('.dragging')), false)
    await seek(135)
    assert.equal((await view()).angle, 0)
    assert.equal(await canvas.evaluate(el => el.matches('.turnable')), false)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await seek(turnEnd - 2.2)
    await grab()
    await move(x - dx)
    await release()
    const paused = await view()
    assert.ok(paused.angle < frame(paused.time).angle - 1.4)
    await page.click('#play')
    await page.waitForFunction(end => window.view.time >= end, turnEnd)
    const front = await view()
    assert.equal(front.angle, frame(front.time).angle)
    await seek(0)
    assert.equal((await view()).angle, frame(0).angle)
    if (touch) {
      // Model a phone whose toolbar leaves the page taller than the screen.
      // A steep diagonal drag must turn the figure without moving the page.
      await page.setViewportSize({ width: 393, height: 659 })
      await page.addStyleTag({ content: 'main { height: calc(100dvh + 90px) !important }' })
      await seek(20)
      const before = await view()
      const touchAt = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y }] })
      await touchAt('touchStart', 180, 420)
      for (let i = 1; i <= 12; i++) await touchAt('touchMove', 180 + i * 5, 420 - i * 14)
      await page.waitForFunction(a => window.view.angle > a + 0.3, before.angle, { timeout: 15000 })
      assert.equal(await page.evaluate(() => scrollY), 0)
      await touchAt('touchEnd')
    }
    await page.close()
    console.log('Manual rotation passed', width)
  }
} finally {
  await browser.close()
  app.close()
}
