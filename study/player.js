import { Rotation } from './rotation.js'
import { personalReplay } from './personal.js'
import { demo, timeline, frame } from './story.js'
import { createBackdrop, createTotals } from './backdrop.js'
import { regions } from './regions.js'
import { createScene } from './scene.js'

const select = (s) => document.querySelector(s)

// Choose one source before anything is drawn. Personal rows come only from
// the local server (server/index.mjs) and are never mixed with the demo.
const params = new URLSearchParams(location.search)
const outcome = params.get('connect')
if (outcome) history.replaceState(null, '', location.pathname)
let session = null
try {
  const res = await fetch('/api/session', { cache: 'no-store' })
  if (res.ok) session = await res.json()
} catch {
  // The offline file and the static test server have no account support.
}
const messages = {
  loading: ['Loading your history…', 'Reading workouts and measurements from Hevy.'],
  empty: [
    'Nothing to replay yet',
    'Your Hevy account has no workouts or body measurements. The demo shows what a replay looks like.',
  ],
  error: [
    'Couldn’t load your history',
    'Hevy didn’t respond. Your history was not changed.',
  ],
  permission: [
    'Hevy didn’t allow access',
    'Workouts and body measurements need read permission. Connect again to grant it.',
  ],
  expired: ['Your session ended', 'Connect again to continue.'],
  declined: ['Hevy access was declined', 'Nothing was read from your account.'],
  failed: ['Couldn’t connect to Hevy', 'Nothing was read from your account.'],
}
let source
let tl = demo,
  personal = false,
  message = outcome in messages && outcome !== 'loading' ? outcome : null
const want = session?.connected && !params.has('demo')
if (message) tl = timeline([])
else if (want) {
  tl = timeline([])
  showMessage('loading')
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    const res = await fetch('/api/history?tz=' + encodeURIComponent(zone), {
      cache: 'no-store',
    })
    const body = await res.json().catch(() => ({}))
    if (res.status === 401) {
      session.connected = false
      message = 'expired'
    } else if (!res.ok) message = body.status === 'permission' ? 'permission' : 'error'
    else if (!body.rows?.length) message = 'empty'
    else {
      source = personalReplay(body.rows)
      tl = timeline(source.rows, { short: !params.has('full') })
      personal = true
      message = null
    }
  } catch {
    message = 'error'
  }
}
const { events, end, comparisons, turnEnd } = tl
if (!message) {
  select('#title').classList.remove('message')
  select('#notice').hidden = true
}

function showMessage(kind) {
  const [title, text] = messages[kind]
  select('#title').classList.add('message')
  select('h1').textContent = title
  const notice = select('#notice')
  notice.hidden = false
  notice.querySelector('span').textContent = text
  const retry = notice.querySelector('#retry')
  retry.hidden = kind === 'loading' || kind === 'empty'
  retry.textContent = kind === 'error' ? 'Try again' : 'Connect again'
  retry.onclick = () =>
    kind === 'error' ? location.reload() : select('#consent').showModal()
  notice.querySelector('#watch').hidden = kind === 'loading'
}

// Header: always say which data is showing.
const label = select('#source'),
  account = select('#account')
if (source?.matched) {
  label.title = 'Some muscles were matched by exercise name.'
  label.setAttribute('aria-description', label.title)
}
const [kind, detail] = personal
  ? ['Your Hevy data', 'Private']
  : message && want
    ? ['Your Hevy data', '']
    : ['Demo', 'Synthetic data']
label.children[0].textContent = kind
label.children[2].textContent = detail
label.children[1].textContent = detail ? ' · ' : ''
if (session?.mode) {
  account.hidden = false
  account.textContent = session.connected
    ? params.has('demo')
      ? 'Show mine'
      : 'Disconnect'
    : 'Connect'
  if (!session.connected) {
    // Narrow phones show "Connect"; the label and dialog keep "Hevy".
    const wide = document.createElement('span')
    wide.className = 'wide'
    wide.textContent = ' Hevy'
    account.append(wide)
    account.setAttribute('aria-label', 'Connect Hevy')
  }
  account.onclick = async () => {
    if (!session.connected) return select('#consent').showModal()
    if (params.has('demo')) return location.assign('/')
    account.disabled = true
    await fetch('/api/disconnect', { method: 'POST' }).catch(() => {})
    location.assign('/')
  }
  select('#consent-key').hidden = session.mode !== 'key'
  select('#consent-oauth').hidden = session.mode !== 'oauth'
}
select('#consent').onclose = () => {
  if (select('#consent').returnValue === 'continue') location.assign('/connect')
}
if (message) showMessage(message)
const play = select('#play'),
  compare = select('#compare'),
  slider = select('input')
const track = select('#track'),
  date = select('h1')
const reading = select('#reading'),
  initial = select('#initial'),
  final = select('#final'),
  arrow = select('#arrow'),
  deltaLabel = select('#reading b'),
  backdrop = createBackdrop(
    select('#medals'),
    select('#sky'),
    select('#stats'),
    tl,
  ),
  speed = select('#speed')
const totals = createTotals(select('#totals'), tl)
const rates = [1, 0.75, 0.5, 1.5]
let rate = 0
speed.onclick = () => {
  rate = (rate + 1) % rates.length
  speed.textContent = rates[rate] + '×'
  speed.setAttribute('aria-label', 'Playback speed, ' + speed.textContent)
}
const motion = matchMedia('(prefers-reduced-motion: reduce)')
slider.max = end
let time = 0,
  running = false,
  before = false,
  last,
  request,
  scene
for (const event of [
  ...events.filter((e) => e.readings && e.at > 0 && e.at < turnEnd),
  ...comparisons,
]) {
  const marker = document.createElement('i')
  marker.style.left = (event.at / end) * 100 + '%'
  marker.classList.toggle('feature', Boolean(event.id))
  track.append(marker)
}

function setText(el, text) {
  if (el.textContent !== text) el.textContent = text
}

function difference(previous, next) {
  const places = Math.max(
    ...[previous, next].map((n) => String(n).split('.')[1]?.length ?? 0),
  )
  return (
    (next > +previous ? '+' : '−') +
    Math.abs(next - previous).toFixed(places) +
    ' cm'
  )
}

const canvas = select('canvas')
const rotation = new Rotation()
let pointer

function drop() {
  rotation.drag = null
  rotation.velocity = 0
  if (pointer == null) return
  if (canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
  pointer = null
  canvas.classList.remove('dragging')
}

canvas.onpointerdown = (e) => {
  if (!canvas.classList.contains('turnable') || pointer != null || !e.isPrimary || e.button !== 0) return
  canvas.setPointerCapture(e.pointerId)
  pointer = e.pointerId
  canvas.classList.add('dragging')
  rotation.grab(e.clientX, e.timeStamp, Math.min(canvas.clientWidth, canvas.clientHeight))
}
canvas.onpointermove = (e) => {
  if (pointer !== e.pointerId) return
  rotation.move(e.clientX, e.timeStamp)
  if (!running) draw()
}
canvas.onpointerup = (e) => {
  if (pointer !== e.pointerId) return
  rotation.move(e.clientX, e.timeStamp)
  rotation.release(e.timeStamp, running && !motion.matches)
  pointer = null
  canvas.classList.remove('dragging')
  if (!running) draw()
}
canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  if (pointer === e.pointerId) drop()
}
window.addEventListener('blur', drop)

function draw(delta = 0) {
  const done = time >= end
  const state = frame(time, motion.matches, tl.replay)
  const remaining = turnEnd - time
  const turnable = Boolean(scene && !message && remaining > 2)
  canvas.classList.toggle('turnable', turnable)
  if (!turnable) drop()
  state.angle = rotation.angle(state.angle, remaining, delta, motion.matches)
  const { comparison, focus, progress } = state
  const title = message
    ? messages[message][0]
    : done
      ? before ? 'First readings' : 'Training summary'
    : focus
      ? regions[focus].label
      : running
        ? state.date
        : state.exactDate
  setText(date, title)
  date.classList.toggle('sr-only', done && !before)
  totals(done, before, state.reduced)
  reading.hidden = !comparison
  let description = title
  if (comparison) {
    const { first, last } = comparison
    const change = difference(first.value, last.value)
    setText(initial, 'Before ' + first.value + ' cm')
    setText(final, 'After ' + last.value + ' cm')
    setText(deltaLabel, change)
    initial.classList.toggle('lit', progress < 0.5)
    final.classList.toggle('lit', progress >= 0.5)
    final.hidden = deltaLabel.hidden = arrow.hidden = progress === 0
    deltaLabel.style.opacity = progress
    description +=
      ', ' + initial.textContent + ', ' + final.textContent + ', ' + change
  } else if (!done) description = state.exactDate
  backdrop(time, state, done)
  slider.value = time
  slider.setAttribute('aria-valuetext', description)
  track.style.setProperty('--progress', (time / end) * 100 + '%')
  track.hidden = done && comparisons.length > 0
  compare.hidden = !done || !comparisons.length
  compare.setAttribute('aria-pressed', before)
  const action = done ? 'Replay' : running ? 'Pause' : 'Play'
  play.setAttribute('aria-label', action)
  select('#play path').setAttribute(
    'd',
    done
      ? 'M4 4v7h7L8 8a6 6 0 1 1-2 6H3a9 9 0 1 0 3-8Z'
      : running
        ? 'M6 4h4v16H6zM14 4h4v16h-4z'
        : 'M6 3v18l15-9Z',
  )
  scene?.draw(state, before, done)
}
function tick(now) {
  // A stalled graphics driver must not skip an entire measurement day.
  const delta = Math.min(0.35, Math.max(0, now - last) / 1000)
  time = Math.min(end, time + delta * rates[rate])
  last = now
  running = time < end
  draw(delta)
  if (running) request = requestAnimationFrame(tick)
}
function toggle() {
  cancelAnimationFrame(request)
  if (time >= end) {
    time = 0
  }
  before = false
  running = !running
  if (!running) rotation.velocity = 0
  last = performance.now()
  draw()
  if (running) request = requestAnimationFrame(tick)
}
play.onclick = toggle
slider.oninput = () => {
  cancelAnimationFrame(request)
  running = false
  drop()
  rotation.offset = 0
  time = +slider.value
  draw()
  if (time === end) compare.focus()
}
function release() {
  if (before) {
    before = false
    draw()
  }
}
compare.onpointerdown = (e) => {
  if (e.button !== 0) return
  compare.setPointerCapture(e.pointerId)
  before = true
  draw()
}
compare.onpointerup =
  compare.onpointercancel =
  compare.onlostpointercapture =
    release
compare.onclick = (e) => {
  if (e.detail === 0) {
    before = !before
    draw()
  }
}
compare.onblur = window.onblur = release
document.onvisibilitychange = () => {
  if (document.hidden) {
    release()
    if (running) toggle()
  }
}
motion.onchange = () => {
  drop()
  rotation.offset = 0
  draw()
}
play.disabled = slider.disabled = true
draw()
try {
  scene = await createScene(canvas)
  new ResizeObserver(() => {
    scene.resize()
    draw()
  }).observe(canvas)
  play.disabled = slider.disabled = Boolean(message)
  // Redraw after the scene swaps the review palette (#blue).
  addEventListener('hashchange', () => draw())
  draw()
} catch (error) {
  select('#error').hidden = false
  console.error(error)
}
