// Read-only Hevy client. Endpoints follow developers.hevy.com (checked
// December 18, 2026). Tests point the base URLs at a local fake.
export function hevyEndpoints(env = globalThis.process?.env ?? {}) {
  return {
    authorize: env.HEVY_AUTHORIZE_URL || 'https://hevy.com/oauth/authorize',
    token: env.HEVY_TOKEN_URL || 'https://hevy.com/api/token',
    api: env.HEVY_API_URL || 'https://api.hevyapp.com',
  }
}

export const endpoints = hevyEndpoints()

export class HevyError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
// Back-off unit in milliseconds. Tests shorten it.
const retryUnit = Number(globalThis.process?.env?.SCULPT_RETRY_MS) || 1000

async function post(url, form) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(form),
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new HevyError(res.status, 'Token request failed')
  const body = await res.json()
  if (typeof body.access_token !== 'string')
    throw new HevyError(502, 'Token response had no access token')
  return {
    access: body.access_token,
    refresh: typeof body.refresh_token === 'string' ? body.refresh_token : null,
    expires: Date.now() + (Number(body.expires_in) || 3600) * 1000,
  }
}

export function exchange(config, code) {
  return post((config.endpoints ?? endpoints).token, {
    grant_type: 'authorization_code',
    code,
    client_id: config.clientId,
    client_secret: config.clientSecret,
  })
}

// Each refresh token works once. Callers serialise refreshes per session.
export function refresh(config, token) {
  return post((config.endpoints ?? endpoints).token, {
    grant_type: 'refresh_token',
    refresh_token: token,
    client_id: config.clientId,
    client_secret: config.clientSecret,
  })
}

// credentials() returns request headers; renew() is called once after a 401.
export function createReader(credentials, renew, { api = endpoints.api, retryMs = retryUnit, raw = false } = {}) {
  // Parallel pages share one renewal; each request retries once after it.
  let renewing = null
  async function get(path, attempt = 0, renewed = false) {
    const res = await fetch(api + path, {
      headers: { Accept: 'application/json', ...(await credentials()) },
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
    })
    if (res.status === 401 && renew && !renewed) {
      await res.body?.cancel()
      renewing ??= renew()
      await renewing
      return get(path, attempt, true)
    }
    // A 429 lasts until Hevy's five-minute window ends and has no Retry-After.
    // The allowance is shared by every visitor, so only retry server errors.
    if (res.status >= 500 && attempt < 2) {
      await res.body?.cancel()
      await sleep(2 ** attempt * retryMs)
      return get(path, attempt + 1, renewed)
    }
    if (!res.ok) {
      await res.body?.cancel()
      throw new HevyError(res.status, 'Hevy request failed')
    }
    return raw ? res.text() : res.json()
  }

  async function pages(path, pageSize, first, last) {
    const items = []
    for (let page = first; page <= last; page += 4) {
      const batch = []
      for (let p = page; p < page + 4 && p <= last; p++)
        batch.push(get(`${path}?page=${p}&pageSize=${pageSize}`))
      items.push(...await Promise.all(batch))
    }
    return items
  }

  return { pages, history: () => readHistory(pages, 4) }
}

export async function readHistory(readPages, batchSize) {
  // One failed collection ends the load. Stop the others from reading on.
  let stopped = false
  async function all(path, key, pageSize) {
    // Unverified: an empty collection may answer 404 rather than an empty page.
    const [first] = await readPages(path, pageSize, 1, 1).catch((e) => {
      if (e.status === 404) return [{ page_count: 1 }]
      throw e
    })
    const count = Math.min(2000, Math.max(1, Number(first.page_count) || 1))
    const items = [...(first[key] ?? [])]
    for (let page = 2; page <= count && !stopped; page += batchSize) {
      const batch = await readPages(path, pageSize, page, Math.min(page + batchSize - 1, count))
      for (const body of batch) items.push(...(body[key] ?? []))
    }
    return items
  }

  const [workouts, measurements, templates] = await Promise.all([
    all('/v1/workouts', 'workouts', 10),
    all('/v1/body_measurements', 'body_measurements', 10),
    // Without read-exercise every lift stays unlit, which is acceptable.
    all('/v1/exercise_templates', 'exercise_templates', 100).catch((e) => {
      if (e.status === 403) return []
      throw e
    }),
  ]).catch((e) => {
    stopped = true
    throw e
  })
  return { workouts, measurements, templates }
}
