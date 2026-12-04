import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const requestHeaders = vi.hoisted(() => ({ value: new Headers() }))
vi.mock('next/headers', () => ({ headers: async () => requestHeaders.value }))

import { CLIENT_IP_HEADER, CLIENT_IP_SIGNATURE_HEADER } from './client-ip-forwarding'
import { forwardingFetch } from './forwarding-fetch'

const SECRET = 'forwarding-fetch-test-secret-0123456789abcdef'
const URL_ = 'https://api.example.test/api/v1/invites/abc'

describe('forwardingFetch', () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))

  beforeEach(() => {
    vi.stubEnv('CLIENT_IP_FORWARDING_SECRET', SECRET)
    vi.stubEnv('CLIENT_IP_PROXY_HOPS', '')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockClear()
    requestHeaders.value = new Headers({ 'x-forwarded-for': '198.51.100.7' })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  const sent = () => fetchMock.mock.calls[0] as [string, RequestInit]

  it('signs a GET with the caller address, keeping what the caller set', async () => {
    await forwardingFetch(URL_, { cache: 'no-store', headers: { accept: 'application/json' } })

    const [url, init] = sent()
    const headers = init.headers as Headers
    expect(url).toBe(URL_)
    expect(init.cache).toBe('no-store')
    expect(headers.get('accept')).toBe('application/json')
    expect(headers.get(CLIENT_IP_HEADER)).toBe('198.51.100.7')
    expect(headers.get(CLIENT_IP_SIGNATURE_HEADER)).toMatch(/^v1\./)
  })

  it('signs for the method actually sent', async () => {
    await forwardingFetch(URL_, { method: 'POST', body: '{}' })
    expect((sent()[1].headers as Headers).get(CLIENT_IP_SIGNATURE_HEADER)).toMatch(/^v1\./)
    expect(sent()[1].method).toBe('POST')
  })

  it('adds nothing while forwarding is not configured', async () => {
    vi.stubEnv('CLIENT_IP_FORWARDING_SECRET', '')
    await forwardingFetch(URL_)
    expect((sent()[1].headers as Headers).has(CLIENT_IP_HEADER)).toBe(false)
  })
})

/**
 * Every request this server makes to the API must carry the end user's signed address, or the
 * API throttles and audits all portal users as this one server (and, for a rate-limited
 * route, one person can use up everyone's budget). forwardingFetch is the one place that adds
 * it, so it is also the one place allowed to call `fetch`. A new raw `fetch(` anywhere else
 * in src fails here: route it through forwardingFetch (or apiFetch, which does).
 */
describe('server-side calls to the API', () => {
  const SRC = join(process.cwd(), 'src')
  const ALLOWED = new Set([join('lib', 'forwarding-fetch.ts')])
  const RAW_FETCH = /(?<![\w$])fetch\s*\(/

  function sources(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) return sources(path)
      return /\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name) ? [path] : []
    })
  }

  it('finds the source tree it is guarding', () => {
    expect(sources(SRC).length).toBeGreaterThan(50)
  })

  it('go through forwardingFetch, never a raw fetch', () => {
    const offenders = sources(SRC)
      .filter((file) => !ALLOWED.has(relative(SRC, file)))
      .flatMap((file) =>
        readFileSync(file, 'utf8')
          .split('\n')
          .map((line, index) => ({ line, index }))
          .filter(({ line }) => RAW_FETCH.test(line))
          .map(({ index }) => `${relative(SRC, file).split(sep).join('/')}:${index + 1}`),
      )
    expect(offenders).toEqual([])
  })

  it('recognises what it is looking for', () => {
    expect(RAW_FETCH.test('await fetch(`${BASE_URL}/x`)')).toBe(true)
    expect(RAW_FETCH.test('globalThis.fetch(url)')).toBe(true)
    expect(RAW_FETCH.test('return fetch (url, init)')).toBe(true)
    expect(RAW_FETCH.test('router.prefetch(path)')).toBe(false)
    expect(RAW_FETCH.test('await forwardingFetch(url)')).toBe(false)
    expect(RAW_FETCH.test('apiFetch<T>(path)')).toBe(false)
  })
})
