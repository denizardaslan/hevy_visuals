// A local stand-in for Hevy's OAuth and read API, for tests only.
// Records are synthetic. Never paste account responses into fixtures.
import { createServer } from 'node:http'
import { once } from 'node:events'

export const credentials = { clientId: 'client-x', clientSecret: 'secret-x' }

export function syntheticAccount() {
  const lifts = [
    ['T1', 'Bench Press (Barbell)', 60],
    ['T2', 'Squat (Barbell)', 80],
    ['T3', 'Seated Row (Cable)', 50],
    ['T4', 'Bicep Curl (Dumbbell)', 14],
  ]
  const workouts = Array.from({ length: 13 }, (_, i) => ({
    id: 'w' + i,
    title: 'Secret workout title',
    description: 'Secret description',
    start_time: new Date(Date.UTC(2025, 0, 6 + i * 3, 17)).toISOString(),
    end_time: new Date(Date.UTC(2025, 0, 6 + i * 3, 18)).toISOString(),
    exercises: [
      { index: 0, title: 'Bench Press (Barbell)', notes: 'Secret note', exercise_template_id: 'T1', sets: [{ type: 'normal', weight_kg: 60 + i, reps: 8 }] },
    ],
  }))
  const measurements = [
    { date: '2025-01-05', waist: 82, right_bicep_cm: 31, weight_kg: 77, picture_url: 'https://example.invalid/secret.jpg' },
    { date: '2025-02-20', waist: 80.5, right_bicep_cm: 31.8 },
  ]
  const templates = [
    { id: 'T1', title: 'Bench Press (Barbell)', primary_muscle_group: 'chest', secondary_muscle_groups: ['triceps'] },
    { id: 'T2', title: 'Squat (Barbell)', primary_muscle_group: 'quadriceps', secondary_muscle_groups: ['glutes', 'hamstrings'] },
    { id: 'T3', title: 'Seated Row (Cable)', primary_muscle_group: 'upper_back', secondary_muscle_groups: ['lats', 'biceps'] },
    { id: 'T4', title: 'Bicep Curl (Dumbbell)', primary_muscle_group: 'biceps', secondary_muscle_groups: ['forearms'] },
  ]
  return { workouts, measurements, templates, lifts }
}

// About ten months of training with four check-ins, for visual review.
export function longerAccount() {
  const { templates, lifts } = syntheticAccount()
  const workouts = []
  for (let day = 0; day < 300; day += 2) {
    if (day > 120 && day < 150) continue
    const pick = [lifts[day % 4], lifts[(day / 2 + 1) % 4]]
    const start = Date.UTC(2025, 0, 6 + day, 18)
    workouts.push({
      id: 'L' + day,
      title: 'Session',
      start_time: new Date(start).toISOString(),
      end_time: new Date(start + (45 + (day % 30)) * 60000).toISOString(),
      exercises: pick.map(([id, title, kg], index) => ({
        index,
        title,
        exercise_template_id: id,
        sets: [
          { type: 'warmup', weight_kg: kg / 2, reps: 10 },
          ...Array.from({ length: 3 + (day % 3) }, () => ({ type: 'normal', weight_kg: kg + Math.floor(day / 40) * 2.5, reps: 8 })),
        ],
      })),
    })
  }
  const measurements = [
    { date: '2025-01-04', chest_cm: 96, right_bicep_cm: 32, left_bicep_cm: 31.5, waist: 84, left_thigh: 55, right_thigh: 55.5, weight_kg: 80 },
    { date: '2025-04-02', chest_cm: 97.5, right_bicep_cm: 32.6, waist: 82.5 },
    { date: '2025-07-12', left_thigh: 56.5, right_thigh: 57, waist: 81 },
    { date: '2025-10-25', chest_cm: 99, right_bicep_cm: 33.4, left_bicep_cm: 33, waist: 80, left_thigh: 57.5 },
  ]
  return { workouts, measurements, templates }
}

function page(res, url, key, rows, size) {
  const p = Number(url.searchParams.get('page'))
  const count = Math.ceil(rows.length / size)
  // Repeat the last row of page 1 on page 2, as a shifting list can.
  const start = Math.max(0, (p - 1) * size - (p > 1 ? 1 : 0))
  res.end(JSON.stringify({ page: p, page_count: count, [key]: rows.slice(start, p * size) }))
}

export async function startFakeHevy(account = syntheticAccount()) {
  const fake = {
    account,
    access: new Set(),
    refreshes: new Map(),
    issued: 0,
    failWorkouts: 0,
    limited: false,
    requests: 0,
    forbidden: false,
    decline: false,
  }
  function issue() {
    const n = ++fake.issued
    fake.access.add('access-' + n)
    fake.refreshes.set('refresh-' + n, true)
    return { access_token: 'access-' + n, refresh_token: 'refresh-' + n, expires_in: 3600, token_type: 'Bearer', user_id: 'user-x', username: 'synthetic', profile_pic: null }
  }
  fake.server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://fake')
    if (url.pathname === '/oauth/authorize') {
      // Consent is automatic here: return to the app like Hevy would.
      const back = new URL(url.searchParams.get('redirect_uri'))
      back.searchParams.set('state', url.searchParams.get('state'))
      back.searchParams.set(...(fake.decline ? ['error', 'access_denied'] : ['code', 'good']))
      return res.writeHead(302, { Location: back.href }).end()
    }
    res.setHeader('Content-Type', 'application/json')
    if (req.method === 'POST' && url.pathname === '/api/token') {
      let body = ''
      for await (const chunk of req) body += chunk
      const form = new URLSearchParams(body)
      if (form.get('client_id') !== credentials.clientId || form.get('client_secret') !== credentials.clientSecret)
        return res.writeHead(401).end()
      if (form.get('grant_type') === 'authorization_code' && form.get('code') === 'good') return res.end(JSON.stringify(issue()))
      if (form.get('grant_type') === 'refresh_token' && fake.refreshes.get(form.get('refresh_token'))) {
        fake.refreshes.set(form.get('refresh_token'), false)
        return res.end(JSON.stringify(issue()))
      }
      return res.writeHead(400).end('{}')
    }
    const token = (req.headers.authorization ?? '').replace('Bearer ', '')
    fake.requests++
    // Hevy sends an empty body and no Retry-After over its shared limit.
    if (fake.limited) return res.writeHead(429).end()
    if (!fake.access.has(token)) return res.writeHead(401).end('{}')
    if (url.pathname === '/v1/workouts') {
      if (fake.forbidden) return res.writeHead(403).end('{}')
      if (fake.failWorkouts > 0) {
        fake.failWorkouts--
        return res.writeHead(500).end('{}')
      }
      return page(res, url, 'workouts', fake.account.workouts, 10)
    }
    if (url.pathname === '/v1/body_measurements') return page(res, url, 'body_measurements', fake.account.measurements, 10)
    if (url.pathname === '/v1/exercise_templates') return page(res, url, 'exercise_templates', fake.account.templates, 100)
    res.writeHead(404).end('{}')
  })
  fake.server.listen(0, '127.0.0.1')
  await once(fake.server, 'listening')
  const base = 'http://127.0.0.1:' + fake.server.address().port
  process.env.HEVY_AUTHORIZE_URL = base + '/oauth/authorize'
  process.env.HEVY_TOKEN_URL = base + '/api/token'
  process.env.HEVY_API_URL = base
  process.env.SCULPT_RETRY_MS = '5'
  return fake
}

export async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1')
  await once(probe, 'listening')
  const { port } = probe.address()
  await new Promise((r) => probe.close(r))
  return port
}

// Start Sculpt against the fake. Import after the fake sets the endpoints.
export async function startSculpt({ recording } = {}) {
  const port = await freePort()
  const origin = 'http://localhost:' + port
  const { readConfig, createApp } = await import('../server/index.mjs')
  const config = readConfig({
    SCULPT_IGNORE_DOTENV: '1',
    HEVY_CLIENT_ID: credentials.clientId,
    HEVY_CLIENT_SECRET: credentials.clientSecret,
    HEVY_REDIRECT_URI: origin + '/api/auth/callback/hevy',
  })
  const app = createApp({ ...config, recording })
  app.listen(port, '127.0.0.1')
  await once(app, 'listening')
  return { app, origin, port }
}
