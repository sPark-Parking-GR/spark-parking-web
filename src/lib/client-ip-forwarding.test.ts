import { createHmac } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const requestHeaders = vi.hoisted(() => ({
  value: new Headers(),
  error: undefined as unknown,
}))
vi.mock('next/headers', () => ({
  headers: async () => {
    if (requestHeaders.error) throw requestHeaders.error
    return requestHeaders.value
  },
}))

import { DynamicServerError } from 'next/dist/client/components/hooks-server-context'
import {
  CLIENT_IP_HEADER,
  CLIENT_IP_SIGNATURE_HEADER,
  CLIENT_IP_UNKNOWN,
  clientIpOf,
  signClientIp,
} from './client-ip-forwarding'

// A fresh module per test: its warnings are once per process, and each test wants its own.
async function fresh() {
  vi.resetModules()
  return import('./client-ip-forwarding')
}

const SECRET = 'shared-vector-secret-0123456789abcdef'
const API_URL = 'https://api.example.test/api/v1/auth/sign-in'

function incoming(forwardedFor?: string) {
  requestHeaders.error = undefined
  requestHeaders.value = new Headers(forwardedFor ? { 'x-forwarded-for': forwardedFor } : {})
}

let warn: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  vi.stubEnv('CLIENT_IP_FORWARDING_SECRET', SECRET)
  vi.stubEnv('CLIENT_IP_PROXY_HOPS', '')
  incoming()
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})

afterEach(() => {
  vi.unstubAllEnvs()
  warn.mockRestore()
})

describe('signClientIp', () => {
  it('produces exactly what the API verifies (vector shared with the API spec)', () => {
    expect(
      signClientIp(SECRET, {
        ip: '198.51.100.7',
        method: 'post',
        url: 'https://api.example.test/api/v1/auth/sign-in?x=1',
        nowMs: 1_800_000_000_000,
        nonce: 'AAAAAAAAAAAAAAAAAAAAAA',
      }),
    ).toEqual({
      [CLIENT_IP_HEADER]: '198.51.100.7',
      [CLIENT_IP_SIGNATURE_HEADER]:
        'v1.1800000000.AAAAAAAAAAAAAAAAAAAAAA.cukxl4Nj0CkGL2m8YB21HzFjsHab6HRC18Gfj1ESZGQ',
    })
  })

  it('uses a fresh nonce for every request', () => {
    const one = signClientIp(SECRET, { ip: '198.51.100.7', method: 'POST', url: API_URL })
    const two = signClientIp(SECRET, { ip: '198.51.100.7', method: 'POST', url: API_URL })
    expect(one[CLIENT_IP_SIGNATURE_HEADER]).not.toBe(two[CLIENT_IP_SIGNATURE_HEADER])
  })
})

describe('clientIpOf', () => {
  it('takes the address the last trusted proxy recorded, not what the client claimed', () => {
    expect(clientIpOf('6.6.6.6, 198.51.100.7', 1)).toBe('198.51.100.7')
    expect(clientIpOf('6.6.6.6, 198.51.100.7, 172.70.1.1', 2)).toBe('198.51.100.7')
  })

  it('accepts IPv6', () => {
    expect(clientIpOf('2001:db8::7', 1)).toBe('2001:db8::7')
  })

  it.each([
    ['no header', null, 1],
    ['an empty header', ' , ', 1],
    ['fewer entries than trusted hops', '198.51.100.7', 2],
    ['something that is not an address', 'unknown', 1],
    ['an address with a port', '198.51.100.7:4433', 1],
  ])('gives nothing usable for %s', (_label, header, hops) => {
    expect(clientIpOf(header, hops)).toBeNull()
  })
})

describe('forwardedClientIpHeaders', () => {
  it('signs the incoming request address for the API call', async () => {
    const { forwardedClientIpHeaders } = await fresh()
    incoming('6.6.6.6, 198.51.100.7')
    const forwarded = await forwardedClientIpHeaders(API_URL, 'POST')

    expect(forwarded[CLIENT_IP_HEADER]).toBe('198.51.100.7')
    const [version, timestamp, nonce, signature] = forwarded[CLIENT_IP_SIGNATURE_HEADER]!.split('.')
    expect(version).toBe('v1')
    const expected = createHmac('sha256', SECRET)
      .update(
        [
          'spark-client-ip/v1',
          timestamp,
          nonce,
          'POST',
          '/api/v1/auth/sign-in',
          '198.51.100.7',
        ].join('\n'),
      )
      .digest('base64url')
    expect(signature).toBe(expected)
    expect(warn).not.toHaveBeenCalled()
  })

  it('honours the configured number of proxy hops', async () => {
    const { forwardedClientIpHeaders } = await fresh()
    vi.stubEnv('CLIENT_IP_PROXY_HOPS', '2')
    incoming('6.6.6.6, 198.51.100.7, 172.70.1.1')
    expect((await forwardedClientIpHeaders(API_URL, 'POST'))[CLIENT_IP_HEADER]).toBe('198.51.100.7')
  })

  it('sends nothing while the secret is unset', async () => {
    const { forwardedClientIpHeaders } = await fresh()
    vi.stubEnv('CLIENT_IP_FORWARDING_SECRET', '')
    incoming('198.51.100.7')
    expect(await forwardedClientIpHeaders(API_URL, 'POST')).toEqual({})
  })

  it.each([
    ['no usable address', 'not-an-ip'],
    ['no X-Forwarded-For at all', undefined],
  ])(
    'signs the unknown sentinel when the request carries %s, and says so once',
    async (_label, forwardedFor) => {
      const { forwardedClientIpHeaders } = await fresh()
      incoming(forwardedFor)
      const first = await forwardedClientIpHeaders(API_URL, 'POST')
      await forwardedClientIpHeaders(API_URL, 'POST')

      expect(first[CLIENT_IP_HEADER]).toBe(CLIENT_IP_UNKNOWN)
      expect(first[CLIENT_IP_SIGNATURE_HEADER]).toMatch(/^v1\./)
      expect(warn).toHaveBeenCalledTimes(1)
      expect(String(warn.mock.calls[0]![0])).toMatch(/X-Forwarded-For/)
    },
  )

  it('signs the sentinel exactly as the API verifies it (vector shared with the API spec)', () => {
    expect(
      signClientIp(SECRET, {
        ip: CLIENT_IP_UNKNOWN,
        method: 'POST',
        url: API_URL,
        nowMs: 1_800_000_000_000,
        nonce: 'AAAAAAAAAAAAAAAAAAAAAA',
      })[CLIENT_IP_SIGNATURE_HEADER],
    ).toBe('v1.1800000000.AAAAAAAAAAAAAAAAAAAAAA.heoGYfyj2rYs13qrcQ462OM0ae3KTpU-Ki77VRySw7M')
  })

  it('signs the sentinel, and warns once, outside a request instead of throwing', async () => {
    const { forwardedClientIpHeaders } = await fresh()
    requestHeaders.error = new Error('`headers` was called outside a request scope')

    const first = await forwardedClientIpHeaders(API_URL, 'GET')
    await forwardedClientIpHeaders(API_URL, 'GET')

    expect(first[CLIENT_IP_HEADER]).toBe(CLIENT_IP_UNKNOWN)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0]![0])).toMatch(/outside a request/)
  })

  it("lets Next's own control flow through (a static render bailing out to dynamic)", async () => {
    const { forwardedClientIpHeaders } = await fresh()
    requestHeaders.error = new DynamicServerError('headers() during prerender')

    await expect(forwardedClientIpHeaders(API_URL, 'GET')).rejects.toBe(requestHeaders.error)
  })

  it('degrades to sending nothing, once loudly, for a secret too short to be one', async () => {
    const { forwardedClientIpHeaders } = await fresh()
    vi.stubEnv('CLIENT_IP_FORWARDING_SECRET', 'short')
    incoming('198.51.100.7')

    expect(await forwardedClientIpHeaders(API_URL, 'POST')).toEqual({})
    expect(await forwardedClientIpHeaders(API_URL, 'POST')).toEqual({})
    expect(warn).toHaveBeenCalledTimes(1)
  })
})

describe('validateClientIpForwarding (server start)', () => {
  it.each([
    ['a secret too short to be one', 'CLIENT_IP_FORWARDING_SECRET', 'short'],
    ['a hop count that is not a number', 'CLIENT_IP_PROXY_HOPS', 'two'],
    ['a hop count out of range', 'CLIENT_IP_PROXY_HOPS', '0'],
  ])('stops the server for %s', async (_label, name, value) => {
    const { validateClientIpForwarding } = await fresh()
    vi.stubEnv(name, value)
    expect(() => validateClientIpForwarding(true)).toThrow(new RegExp(name))
  })

  it('warns in production when the secret is unset', async () => {
    const { validateClientIpForwarding } = await fresh()
    vi.stubEnv('CLIENT_IP_FORWARDING_SECRET', '')
    validateClientIpForwarding(true)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0]![0])).toMatch(/CLIENT_IP_FORWARDING_SECRET is unset/)
  })

  it('stays quiet in development, or once configured', async () => {
    const { validateClientIpForwarding } = await fresh()
    vi.stubEnv('CLIENT_IP_FORWARDING_SECRET', '')
    validateClientIpForwarding(false)
    vi.stubEnv('CLIENT_IP_FORWARDING_SECRET', SECRET)
    validateClientIpForwarding(true)
    expect(warn).not.toHaveBeenCalled()
  })
})
