// Render the link preview and touch icon from the fictional demo.
// Needs Chromium: set CHROMIUM_PATH or run npx playwright install chromium.
import './prepare.mjs'
import { chromium } from 'playwright'
import { readConfig, createApp } from '../server/index.mjs'

const app = createApp(readConfig({ SCULPT_IGNORE_DOTENV: '1', PORT: '4191' }))
await new Promise((resolve) => app.listen(4191, '127.0.0.1', resolve))
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
  await page.goto('http://localhost:4191/')
  await page.waitForSelector('#play:enabled')
  await page.addStyleTag({ content: `
    header, footer, #medals, #totals { display: none !important }
    main { display: block !important; width: 1200px !important; max-width: none !important }
    section { position: absolute !important; left: 560px; top: 0; width: 640px !important; height: 630px !important }
    #share { position: absolute; left: 80px; top: 170px; width: 540px; color: #fff }
    #share svg { display: block; width: 72px !important; height: 72px !important; margin: 0 0 0 -8px !important; transform: none !important; fill: none; stroke: #4598ff; stroke-width: 3; stroke-linecap: round }
    #share p { margin: 0; text-align: left }
    #share .name { font-size: 40px; font-weight: 750; margin: 8px 0 24px }
    #share .line { font-size: 60px; font-weight: 750; line-height: 1.08; letter-spacing: -1.5px }
    #share .note { font-size: 24px; color: #bac3d3; margin-top: 28px }
  ` })
  await page.evaluate(() => {
    const text = document.createElement('div')
    text.id = 'share'
    text.innerHTML = '<svg viewBox="0 0 32 32"><path d="M4 15Q7 3 22 4M4 22Q8 10 27 10M8 28Q12 17 28 17"/></svg>' +
      '<p class="name">Sculpt</p><p class="line">Watch your training take shape.</p>' +
      '<p class="note">An independent companion for Hevy</p>'
    document.body.append(text)
    const slider = document.querySelector('#track input')
    slider.value = 7.4
    slider.dispatchEvent(new Event('input'))
  })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: 'study/share.png' })
  const icon = await browser.newPage({ viewport: { width: 180, height: 180 } })
  await icon.setContent('<body style="margin:0;background:#0b111b"><svg viewBox="-6 -6 44 44" width="180" height="180" fill="none" stroke="#4598ff" stroke-width="3" stroke-linecap="round"><path d="M4 15Q7 3 22 4M4 22Q8 10 27 10M8 28Q12 17 28 17"/></svg>')
  await icon.screenshot({ path: 'study/touch-icon.png' })
} finally {
  await browser.close()
  app.close()
}
