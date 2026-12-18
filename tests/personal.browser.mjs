import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { startFakeHevy, startSculpt, longerAccount } from './fake-hevy.mjs'

const fake = await startFakeHevy({ ...longerAccount(), measurements: [], templates: [] })
const { app, origin } = await startSculpt()
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  for (const width of [320, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: width === 320 ? 680 : 800 } })
    page.setDefaultTimeout(90000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const ready = () => page.waitForSelector('#play:enabled')
    const capture = async name => {
      if (process.env.CAPTURES) await page.screenshot({ path: process.env.CAPTURES + '/preview-' + width + '-' + name + '.png' })
    }
    await page.goto(origin + '/connect')
    await ready()
    assert.equal(await page.locator('#heat-jump, #sample, #tools').count(), 0)
    assert.match(await page.getAttribute('#source', 'title'), /by exercise name/)
    const slider = page.locator('input')
    const end = +(await slider.getAttribute('max'))
    assert.equal(end, 50)
    const seek = t => slider.evaluate((el, t) => {
      el.value = t
      el.dispatchEvent(new Event('input'))
    }, t)
    const checkSpacing = async () => {
      const stage = await page.locator('section').boundingBox()
      const target = Math.min(stage.width * .354, stage.height * .285)
      const centers = await page.locator('#medals .medal:not([hidden])').evaluateAll(items =>
        items.map(el => el.getBoundingClientRect().left + el.offsetWidth / 2))
      assert.ok(centers.length > 0)
      for (const x of centers)
        assert.ok(Math.abs(Math.abs(x - width / 2) - target) <= Math.min(.016 * width, .04 * stage.height) + 3)
    }
    await seek(9)
    await checkSpacing()
    const date = await page.textContent('h1')
    await page.click('#play')
    await page.waitForFunction(() => +document.querySelector('input').value > 9)
    await page.click('#play')
    await capture('heat')
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth && document.body.scrollHeight <= innerHeight))
    // Let the player stop naturally, then check that no red light remains.
    // Read the composited image because WebGL discards its drawing buffer.
    const redPixels = async () => page.evaluate(async bytes => {
      const canvas = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: 'image/png' }))
      const copy = document.createElement('canvas')
      copy.width = 160
      copy.height = 240
      const ctx = copy.getContext('2d')
      ctx.drawImage(canvas, 0, 0, copy.width, copy.height)
      const data = ctx.getImageData(0, 0, copy.width, copy.height).data
      let red = 0
      for (let i = 0; i < data.length; i += 4)
        if (data[i] > data[i + 1] + 35 && data[i] > data[i + 2] + 35) red++
      canvas.close()
      return red
    }, [...await page.locator('canvas').screenshot({
      // The glowing medal overlay shares the sculpture's stage.
      style: '#totals { visibility: hidden !important }',
    })])
    await seek(end - 1)
    assert.ok(await redPixels() > 0, 'last week is lit before fading')
    await page.click('#play')
    await page.waitForSelector('#play[aria-label="Replay"]')
    assert.ok(await page.isVisible('#totals'))
    await page.waitForSelector('#totals[data-complete=true]')
    assert.equal(await page.textContent('#totals .total:last-of-type span'), 'Active weeks')
    assert.deepEqual(await page.locator('#totals b').allTextContents(), ['136', '1,086', '134h', '40'])
    await page.waitForFunction(() => document.querySelectorAll('.total').length === 4 &&
      [...document.querySelectorAll('.total')].every(el => el.getAnimations().length === 0))
    const settled = () => page.locator('.total').evaluateAll(items => items.map(el => {
      const { x, y, width } = el.querySelector('b').getBoundingClientRect()
      const rim = el.querySelector('.rim')
      return { x: x + width / 2, y, shine: getComputedStyle(rim).backgroundPosition,
        looping: rim.getAnimations()[0]?.effect.getTiming().iterations === Infinity }
    }))
    const positions = await settled()
    assert.ok(positions.every((p, i) => p.looping && (i % 2 ? p.x > width / 2 : p.x < width / 2)))
    assert.ok(positions[2].y > positions[0].y && positions[3].y > positions[1].y)
    await page.waitForTimeout(450)
    const later = await settled()
    assert.ok(later.every((p, i) => p.y === positions[i].y && p.x === positions[i].x && p.shine !== positions[i].shine))
    await capture('finish')
    assert.ok(await page.locator('#totals .total').evaluateAll(items => items.every(el => {
      const bounds = el.getBoundingClientRect()
      return [...el.children].every(child => {
        const box = child.getBoundingClientRect()
        return box.left >= bounds.left - 1 && box.right <= bounds.right + 1
      })
    }) && document.body.scrollWidth <= innerWidth))
    assert.equal(await redPixels(), 0)
    assert.equal(await page.getAttribute('#play', 'aria-label'), 'Replay')
    assert.ok(await page.locator('#compare').isHidden())
    await page.click('#play')
    await page.waitForFunction(() => +document.querySelector('input').value < 9)
    assert.ok(await page.isHidden('#totals'))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await seek(end)
    assert.ok(await page.isVisible('#totals'))
    await seek(20)
    await seek(9)
    assert.ok(await page.isHidden('#totals'))
    assert.equal(await page.textContent('h1'), date)
    await checkSpacing()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    assert.deepEqual(await slider.evaluate(el => {
      el.value = el.max
      el.dispatchEvent(new Event('input'))
      const totals = document.querySelector('#totals')
      return [totals.querySelectorAll('.total').length, [...totals.querySelectorAll('.total')].every(el => el.getAnimations()[0].effect.getKeyframes()[0].transform.includes('translateY')), ...Array.from(totals.querySelectorAll('b'), b => b.textContent)]
    }), [4, true, '0', '0', '0h', '0'])
    await page.goto(origin + '/?sample')
    await ready()
    assert.equal(+(await slider.getAttribute('max')), end)
    assert.equal(await page.textContent('#source'), 'Your Hevy data · Private')
    assert.deepEqual(errors, [])
    await page.close()
    console.log('Workout-only playback passed', width)
  }
} finally {
  await browser.close()
  app.close()
  fake.server.close()
}
