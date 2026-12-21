import { DurableObject } from 'cloudflare:workers'

const metrics = ['replayOpens', 'hevyConnections']
const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' }

export function usageEnabled(env) {
  return /^[\da-f]{64}$/.test(env.SCULPT_USAGE_READ_KEY ?? '')
}

export function usageAllowed(request) {
  return request.headers.get('Sec-GPC') !== '1' &&
    !/(?:^|;\s*)__Host-sculpt_usage=off(?:;|$)/.test(request.headers.get('Cookie') ?? '')
}

function usage(ctx) {
  return ctx.exports.SculptUsage.getByName('totals')
}

export async function recordUsage(ctx, metric) {
  await usage(ctx).increment(metric)
}

export async function usageRequest(request, env, ctx) {
  const empty = status => new Response(null, { status, headers })
  if (!usageEnabled(env)) return empty(404)
  if (request.method !== 'GET') return empty(405)
  const authorization = request.headers.get('Authorization') ?? ''
  if (!/^Bearer [\da-f]{64}$/.test(authorization)) return empty(404)
  const encoder = new TextEncoder()
  if (!crypto.subtle.timingSafeEqual(encoder.encode(authorization.slice(7)), encoder.encode(env.SCULPT_USAGE_READ_KEY))) {
    return empty(404)
  }
  return Response.json(await usage(ctx).totals(), { headers })
}

export class SculptUsage extends DurableObject {
  increment(metric) {
    if (!metrics.includes(metric)) throw new TypeError('Unknown usage metric')
    // Synchronous storage calls in one turn prevent interleaved updates.
    const kv = this.ctx.storage.kv
    kv.put(metric, (kv.get(metric) ?? 0) + 1)
  }

  totals() {
    return Object.fromEntries(metrics.map(metric => [metric, this.ctx.storage.kv.get(metric) ?? 0]))
  }
}
