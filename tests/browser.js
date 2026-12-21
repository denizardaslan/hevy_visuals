import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { freePort } from './fake-hevy.mjs'

// The demo through the same server as `npm start`, without account settings.
const server = spawn(process.execPath, ['server/index.mjs'], {
  env: { ...process.env, SCULPT_IGNORE_DOTENV: '1', PORT: String(await freePort()) },
})
let browser
try {
  const [log] = await once(server.stdout, 'data')
  const url = log.toString().match(/http:\/\/localhost:\d+/)[0]
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  await Promise.all(
    [
      { width: 320, height: 680 },
      { width: 1280, height: 800 },
    ].map(async (viewport) => {
      const page = await browser.newPage({ viewport })
      page.setDefaultTimeout(60000)
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text())
      })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(url + '/?demo&full')
      const play = page.locator('#play'),
        compare = page.locator('#compare')
      const slider = page.locator('input')
      const seek = (t) =>
        slider.evaluate((el, t) => {
          el.value = t
          el.dispatchEvent(new Event('input'))
        }, t)
      const capture = async (name) => {
        if (process.env.CAPTURES)
          await page.screenshot({
            path: process.env.CAPTURES + '/' + viewport.width + name + '.png',
          })
      }
      await page.waitForSelector('#play:enabled')
      assert.equal(await play.getAttribute('aria-label'), 'Play')
      await page.waitForSelector('#track:visible')
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      assert.equal(
        await page.evaluate(
          () =>
            document.body.scrollWidth <= innerWidth &&
            document.body.scrollHeight <= innerHeight,
        ),
        true,
      )
      // Observe the player in the page. Playwright commands can be several
      // seconds apart on software WebGL and miss the end of a shot.
      await page.evaluate(() => {
        window.playback = []
        const watch = new MutationObserver(() => {
          const button = document.querySelector('#play')
          window.playback.push({
            date: document.querySelector('h1').textContent,
            action: button.getAttribute('aria-label'),
            time: +document.querySelector('input').value,
          })
        })
        watch.observe(document.querySelector('h1'), { childList: true })
      })
      const speed = page.locator('#speed')
      for (const rate of ['0.75×', '0.5×', '1.5×']) {
        await speed.press('Enter')
        assert.equal(await speed.innerText(), rate)
      }
      await play.click()
      await compare.waitFor({ timeout: 1800000 })
      const observed = await page.evaluate(() => window.playback)
      const months = Array.from({ length: 24 }, (_, i) =>
        new Date(Date.UTC(2024, i, 1)).toLocaleDateString('en-GB', {
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        }),
      )
      assert.deepEqual(
        observed.filter((s) => s.action === 'Pause').map((s) => s.date),
        [...months, 'Right upper arm', 'Chest', 'Left thigh'],
      )
      assert.deepEqual(observed.at(-1), {
        date: 'Training summary',
        time: 150,
        action: 'Replay',
      })
      await speed.press('Enter')
      assert.equal(await speed.innerText(), '1×')
      const canvas = page.locator('canvas')
      assert.equal(await canvas.getAttribute('role'), null)
      await capture('end')
      await compare.hover()
      await page.mouse.down()
      assert.equal(await page.locator('h1').innerText(), 'First readings')
      await page.mouse.up()
      assert.equal(await page.locator('h1').innerText(), 'Training summary')
      await compare.press('Enter')
      assert.equal(await compare.getAttribute('aria-pressed'), 'true')
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      assert.equal(await compare.getAttribute('aria-pressed'), 'false')
      // Check the reset before the next animation frame. On a software
      // renderer two separate automation clicks can span an entire event.
      const restarted = await play.evaluate((button) => {
        button.click()
        const result = [
          document.querySelector('h1').textContent,
          document.querySelector('input').value,
          button.getAttribute('aria-label'),
        ]
        button.click()
        return result
      })
      assert.deepEqual(restarted, ['January 2024', '0', 'Pause'])
      assert.equal(await canvas.getAttribute('role'), null)
      for (const [t, name] of [
        [0, 'start'],
        [2.8, 'front'],
        [18.5, 'stream'],
        [7.9, 'side'],
        [40, 'duration'],
        [58, 'break'],
        [66, 'back'],
        [72.5, 'otherSide'],
        [119, 'records'],
        [132, 'wide'],
        [133.7, 'before'],
        [135, 'arm'],
        [136, 'after'],
        [141, 'chest'],
        [147, 'thigh'],
      ]) {
        await seek(t)
        await capture(name)
      }
      // Measure the opaque silhouette with the camera locked. Sample the
      // chest below the armpits, where the arms separate from the torso.
      const widthAt = (t, fraction) =>
        slider.evaluate(
          (el, { t, fraction }) => {
            el.value = t
            el.dispatchEvent(new Event('input'))
            const source = document.querySelector('canvas')
            const row = document.createElement('canvas')
            row.width = source.width
            const ctx = row.getContext('2d')
            ctx.drawImage(
              source,
              0,
              Math.floor(source.height * fraction),
              row.width,
              1,
              0,
              0,
              row.width,
              1,
            )
            const pixels = ctx.getImageData(0, 0, row.width, 1).data
            const opaque = (x) => pixels[x * 4 + 3] > 240
            let left = Math.floor(row.width / 2),
              right = left
            while (opaque(left)) left--
            while (opaque(right)) right++
            return ((right - left - 1) * source.clientWidth) / source.width
          },
          { t, fraction },
        )
      const medals = page.locator('.medal:not([hidden])')
      const reading = page.locator('#reading')
      for (const [at, region, first, last, delta] of [
        [132, 'Right upper arm', '29.0', '32.4', '+3.4'],
        [138, 'Chest', '94', '100', '+6'],
        [144, 'Left thigh', '50.0', '53.5', '+3.5'],
      ]) {
        const fraction = region === 'Chest' ? 0.54 : 0.48
        const beforeWidth = await widthAt(at + 1.7, fraction)
        assert.equal(await medals.count(), 0)
        assert.equal(await page.locator('h1').innerText(), region)
        assert.equal(await reading.innerText(), 'Before ' + first + ' cm')
        const afterWidth = await widthAt(at + 4.1, fraction)
        console.log(
          viewport.width,
          region,
          'change in CSS pixels',
          afterWidth - beforeWidth,
        )
        assert.ok(afterWidth > beforeWidth, region)
        assert.equal(
          await page.locator('#final').innerText(),
          'After ' + last + ' cm',
        )
        assert.equal(
          await page.locator('#reading b').innerText(),
          delta + ' cm',
        )
        assert.equal(
          await page.evaluate(() => document.body.scrollWidth <= innerWidth),
          true,
        )
      }
      const snapshot = () =>
        medals.evaluateAll((items) =>
          items.map((el) => ({
            text: el.textContent,
            top: el.style.top,
            alpha: el.style.opacity,
            frame: el.querySelector('.rim').style.backgroundPosition,
          })),
        )
      await seek(18.5)
      const stream = await snapshot()
      assert.ok(
        stream.length >= 4 && stream.some((s) => s.text.includes('32 kg')),
      )
      assert.equal(await reading.isVisible(), false)
      assert.match(await page.locator('h1').innerText(), /Apr 2024/)
      await seek(40)
      assert.match(await page.locator('#stats').innerText(), /86 min/)
      await seek(132)
      assert.equal(await medals.count(), 0)
      await seek(18.5)
      assert.deepEqual(await snapshot(), stream)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await seek(2.3)
      const fixed = await snapshot()
      await seek(2.5)
      assert.deepEqual(await snapshot(), fixed)
      assert.equal(await page.locator('#sky').isVisible(), false)
      await seek(136)
      await capture('reduced')
      assert.equal(await page.locator('#final').innerText(), 'After 32.4 cm')
      if (viewport.width === 320) {
        // Render the same point on the chest with identical light and pose.
        // This tests the actual shader, including its transfer to the display.
        const swatches = await page.evaluate(async () => {
          const { createScene } = await import('./scene.js')
          const { frame } = await import('./story.js')
          const { muscles } = await import('./heat.js')
          const surface = document.createElement('canvas')
          surface.style.cssText =
            'position:fixed;top:0;width:320px;height:500px'
          document.body.append(surface)
          const scene = await createScene(surface)
          const row = document.createElement('canvas')
          row.width = row.height = 1
          const ctx = row.getContext('2d')
          const colors = [0, 0.23, 0.51, 0.85, 0.23].map((value, time) => {
            const state = frame(0)
            state.time = time
            state.heat[muscles.indexOf('chest')] = value
            scene.draw(state, false, false)
            ctx.drawImage(surface, 183, 136, 1, 1, 0, 0, 1, 1)
            return Array.from(ctx.getImageData(0, 0, 1, 1).data)
          })
          surface.remove()
          return colors
        })
        const [rest, light, medium, dark, again] = swatches
        assert.deepEqual(light, again)
        assert.ok(
          Math.abs(rest[2] - rest[0]) < 25 && dark[0] - dark[2] > 45,
          JSON.stringify(swatches),
        )
        // Training is red light (D37, D38). The stone darkens under the glow,
        // so total brightness barely moves: check that redness rises instead.
        // A light week may only tint the gap between two fibres.
        const redness = ([r, g, b]) => r - (g + b) / 2
        assert.ok(redness(light) > 8, JSON.stringify(swatches))
        assert.ok(
          redness(light) < redness(medium) && redness(medium) < redness(dark),
          JSON.stringify(swatches),
        )
        assert.ok(redness(medium) > 30 && redness(dark) > 80, JSON.stringify(swatches))
        console.log(
          'Chest at rest, light, medium and heavy',
          swatches.slice(0, 4),
        )
      }
      assert.deepEqual(errors, [])
      console.log('Playback passed', viewport)
      await page.close()
    }),
  )
} finally {
  server.kill()
  await browser?.close()
}
