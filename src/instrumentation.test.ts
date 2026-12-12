import { afterEach, describe, expect, it, vi } from 'vitest'

const validate = vi.hoisted(() => vi.fn())
vi.mock('./lib/client-ip-forwarding', () => ({ validateClientIpForwarding: validate }))

import { register } from './instrumentation'

describe('register', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    validate.mockReset()
  })

  it('checks the client-IP forwarding settings when a Node server starts', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs')
    vi.stubEnv('NODE_ENV', 'production')
    await register()
    expect(validate).toHaveBeenCalledWith(true)
  })

  it('lets a bad setting stop the server', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs')
    validate.mockImplementation(() => {
      throw new Error('CLIENT_IP_PROXY_HOPS: Expected number')
    })
    await expect(register()).rejects.toThrow(/CLIENT_IP_PROXY_HOPS/)
  })

  it('leaves the edge runtime (middleware) alone', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'edge')
    await register()
    expect(validate).not.toHaveBeenCalled()
  })
})
