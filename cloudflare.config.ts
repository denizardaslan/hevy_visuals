import { bindings, defineConfig, exports as workerExports } from 'cf/config'

const origin = 'https://sculpt.denizaa.com'

export default defineConfig({
  worker: {
    name: 'sculpt',
    compatibilityDate: '2026-12-21',
    compatibilityFlags: ['fetch_redirect_error'],
    entrypoint: './worker/index.mjs',
    domains: [new URL(origin).hostname],
    workersDev: false,
    assets: { runWorkerFirst: ['/api/*', '/connect'] },
    env: {
      SCULPT_ORIGIN: bindings.text(origin),
    },
    exports: {
      SculptSession: workerExports.durableObject({ storage: 'sqlite' }),
      SculptUsage: workerExports.durableObject({ storage: 'sqlite' }),
      HevyPages: workerExports.worker(),
    },
    // OAuth callback URLs carry a one-time code. Omit invocation logs and traces.
    observability: { enabled: false },
  },
})
