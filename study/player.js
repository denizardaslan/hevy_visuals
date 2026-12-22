import { loadRecording, parseRecording, recordingTimeline, saveRecording } from './recording-file.js'
import { Rotation } from './rotation.js'
import { personalReplay } from './personal.js'
import { demo, timeline, frame } from './story.js'
import { shortDemo } from './short-demo.js'
import { createBackdrop, createTotals } from './backdrop.js'
import { regions } from './regions.js'
import { createScene } from './scene.js'
import { setupUsage } from './usage.js'
import { clearReplay, loadReplay, saveReplay } from './replay-cache.js'

const select = (s) => document.querySelector(s)

// Choose one source before anything is drawn. Personal rows come only from
// the local server (server/index.mjs). The public demo uses its own fixture.
const params = new URLSearchParams(location.search)
const offline = location.protocol === 'file:'
const outcome = params.get('connect')
if (outcome) history.replaceState(null, '', location.pathname)
const syntheticRecording = document.documentElement.dataset.recording === 'demo' || params.has('short-demo')
const offlineRecording = document.documentElement.dataset.recording === 'file'
const fromFile = !syntheticRecording && (offlineRecording || params.has('recording-file'))
let session = null
if (!syntheticRecording && !fromFile && !offline) {
  try {
    const res = await fetch('/api/session', { cache: 'no-store' })
    if (res.ok) session = await res.json()
  } catch {
    // Static previews have no account support.
  }
}
if (session?.usage === true) setupUsage()
if (session && !session.connected) clearReplay()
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
  busy: [
    'Sculpt is busy right now',
    'Hevy limits how many histories Sculpt can load at once. Try again in about five minutes.',
  ],
  permission: [
    'Hevy didn’t allow access',
    'Workouts and body measurements need read permission. Connect again to grant it.',
  ],
  expired: ['Your session ended', 'Connect again to continue.'],
  declined: ['Hevy access was declined', 'Nothing was read from your account.'],
  recording: ['Recording preview unavailable', 'Check the local recording setup and make sure there is a workout after the baseline.'],
  invalid: [
    'That sign-in link expired',
    'If Hevy opened a different browser or app, connect again from this one.',
  ],
  failed: ['Couldn’t connect to Hevy', 'Nothing was read from your account.'],
}
let source
const sample = offline || params.has('full') ? demo : shortDemo
let tl = syntheticRecording ? shortDemo : sample,
  personal = false,
  message = !syntheticRecording && outcome in messages && outcome !== 'loading' ? outcome : null
const want = session?.connected && !params.has('demo')
const recordingHome = session?.recordingHome && !params.has('demo')
const recording = fromFile || recordingHome || (want && session.recording && params.has('recording'))
if (fromFile) {
  const main = select('main')
  main.classList.add('recording-import')
  source = await loadRecording(select('#title'))
  main.classList.remove('recording-import')
  tl = source.replay
  personal = true
  message = null
} else if (recordingHome) {
  try {
    const res = await fetch('/api/recording-home', { cache: 'no-store' })
    if (!res.ok) throw Error('Recording unavailable')
    source = parseRecording(await res.text())
    tl = source.replay
    personal = true
  } catch {
    tl = timeline([])
    message = 'recording'
  }
} else if (message) tl = timeline([])
else if (want) {
  tl = timeline([])
  showMessage('loading')
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    const copy = { tag: session.tag, zone }
    const saved = recording ? null : loadReplay(copy)
    const res = saved ? null : await fetch('/api/history?' + new URLSearchParams({ tz: zone, ...(recording && { recording: '1' }) }), {
      cache: 'no-store',
    })
    const body = saved ? { rows: saved } : await res.json().catch(() => ({}))
    if (res?.status === 401) {
      session.connected = false
      message = 'expired'
    } else if (res && !res.ok) message = ['permission', 'recording', 'busy'].includes(body.status) ? body.status : 'error'
    else if (!body.rows?.length) message = 'empty'
    else {
      if (!saved && !recording) saveReplay({ ...copy, rows: body.rows })
      source = personalReplay(body.rows)
      tl = recording ? recordingTimeline(source.rows) : timeline(source.rows, { short: !params.has('full') })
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
  retry.hidden = ['loading', 'empty', 'recording'].includes(kind)
  const reload = kind === 'error' || kind === 'busy'
  retry.textContent = reload ? 'Try again' : 'Connect again'
  retry.onclick = () =>
    reload ? location.reload() : select('#consent').showModal()
  notice.querySelector('#watch').hidden = kind === 'loading'
}

// The header shows the source for personal and mixed-data replays.
const label = select('#source'),
  account = select('#account')
if (source?.matched) {
  label.title = 'Some muscles were matched by exercise name.'
  label.setAttribute('aria-description', label.title)
}
const [kind, detail] = recording && personal
  ? ['Real workouts', 'Fictional follow-up']
  : personal
  ? ['Your Hevy data', 'Private']
  : message && want
    ? ['Your Hevy data', '']
    : ['Demo', 'Synthetic data']
label.children[0].textContent = kind
label.children[2].textContent = detail
label.children[1].textContent = detail ? ' · ' : ''
label.hidden = !personal && !(message && want)
if (session?.mode) {
  account.hidden = false
  account.classList.toggle('connect', !session.connected)
  account.textContent = session.connected
    ? params.has('demo')
      ? 'Show mine'
      : 'Disconnect'
    : 'Connect with Hevy'
  account.onclick = async () => {
    if (!session.connected) {
      if (running) toggle()
      return select('#consent').showModal()
    }
    if (params.has('demo')) return location.assign('/')
    account.disabled = true
    clearReplay()
    await fetch('/api/disconnect', { method: 'POST' }).catch(() => {})
    location.assign('/')
  }
  select('#consent-key').hidden = session.mode !== 'key'
  select('#consent-oauth').hidden = session.mode !== 'oauth'
  select('#consent-privacy').hidden = session.mode !== 'oauth'
}
select('#consent').onclose = () => {
  if (select('#consent').returnValue === 'continue') {
    clearReplay()
    location.assign('/connect')
  }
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
const recordingIntro = recordingHome || offlineRecording || syntheticRecording
let intro = (recordingIntro || (offline && !personal)) && !message && !params.has('demo')
const startLabel = select('#start-label')
if (recordingIntro) startLabel.textContent = 'Play recording'
const introNote = select('#intro-note')
const recordingLink = select('#recording')
recordingLink.hidden = !personal || !session?.recording
if (recording && personal && !fromFile && !recordingHome) {
  const download = select('#download-recording')
  download.hidden = false
  download.onclick = () => saveRecording(source)
  recordingLink.href = '/'
  recordingLink.textContent = 'Exit recording preview'
}
function showIntro() {
  select('main').classList.toggle('intro', intro)
  startLabel.hidden = introNote.hidden = !intro
}
showIntro()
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
  const title = intro
    ? 'Watch your training take shape.'
    : message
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
    setText(initial, (recording ? 'Baseline ' : 'Before ') + first.value + ' cm')
    setText(final, (recording ? 'Fictional ' : 'After ') + last.value + ' cm')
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
  const action = intro ? startLabel.textContent : done ? 'Replay' : running ? 'Pause' : 'Play'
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
  if (intro) {
    intro = false
    showIntro()
  }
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
  if (!intro && !personal && !message && !offline && !recordingIntro && !motion.matches && !document.hidden) toggle()
  else draw()
} catch (error) {
  select('#error').hidden = false
  console.error(error)
}
