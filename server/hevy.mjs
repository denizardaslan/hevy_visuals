// Read-only Hevy client. Endpoints follow developers.hevy.com (checked
// December 18, 2026). Tests point the base URLs at a local fake.
export const endpoints = {
  authorize: process.env.HEVY_AUTHORIZE_URL || 'https://hevy.com/oauth/authorize',
  token: process.env.HEVY_TOKEN_URL || 'https://hevy.com/api/token',
  api: process.env.HEVY_API_URL || 'https://api.hevyapp.com',
}

export class HevyError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
// Back-off unit in milliseconds. Tests shorten it.
const retryUnit = Number(process.env.SCULPT_RETRY_MS) || 1000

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
  return post(endpoints.token, {
    grant_type: 'authorization_code',
    code,
    client_id: config.clientId,
    client_secret: config.clientSecret,
  })
}

// Each refresh token works once. Callers serialise refreshes per session.
export function refresh(config, token) {
  return post(endpoints.token, {
    grant_type: 'refresh_token',
    refresh_token: token,
    client_id: config.clientId,
    client_secret: config.clientSecret,
  })
}

// credentials() returns request headers; renew() is called once after a 401.
export function createReader(credentials, renew) {
  // Parallel pages share one renewal; each request retries once after it.
  let renewing = null
  async function get(path, attempt = 0, renewed = false) {
    const res = await fetch(endpoints.api + path, {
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
    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      const wait = Math.min(8, Number(res.headers.get('retry-after')) || 2 ** attempt)
      await res.body?.cancel()
      await sleep(wait * retryUnit)
      return get(path, attempt + 1, renewed)
    }
    if (!res.ok) {
      await res.body?.cancel()
      throw new HevyError(res.status, 'Hevy request failed')
    }
    return res.json()
  }

  // page_count comes with the first page. Read the rest a few at a time.
  async function all(path, key, pageSize, limit = 2000) {
    // Unverified: an empty collection may answer 404 rather than an empty page.
    const first = await get(`${path}?page=1&pageSize=${pageSize}`).catch((e) => {
      if (e.status === 404) return { page_count: 1 }
      throw e
    })
    const pages = Math.min(limit, Math.max(1, Number(first.page_count) || 1))
    const items = [...(first[key] ?? [])]
    for (let page = 2; page <= pages; page += 4) {
      const batch = []
      for (let p = page; p < page + 4 && p <= pages; p++)
        batch.push(get(`${path}?page=${p}&pageSize=${pageSize}`))
      for (const body of await Promise.all(batch)) items.push(...(body[key] ?? []))
    }
    return items
  }

  return {
    async history() {
      const [workouts, measurements, templates] = await Promise.all([
        all('/v1/workouts', 'workouts', 10),
        all('/v1/body_measurements', 'body_measurements', 10),
        // Without read-exercise every lift stays unlit, which is acceptable.
        all('/v1/exercise_templates', 'exercise_templates', 100).catch((e) => {
          if (e.status === 403) return []
          throw e
        }),
      ])
      return { workouts, measurements, templates }
    },
  }
}
