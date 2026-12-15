import { beforeEach, describe, expect, it, vi } from 'vitest'

const apiFetch = vi.fn()

vi.mock('./api', () => {
  class ApiError extends Error {
    constructor(
      message: string,
      readonly status: number,
      readonly errors?: unknown,
      readonly code?: string,
    ) {
      super(message)
    }
  }
  class AuthRequiredError extends Error {}
  return { apiFetch: (...args: unknown[]) => apiFetch(...args), ApiError, AuthRequiredError }
})
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
}))

import { ApiError } from './api'
import { reactivateOperatorAction, verifyOperatorAction } from './operator-actions'

function form(id: string): FormData {
  const data = new FormData()
  data.set('id', id)
  return data
}

const idle = { ok: true } as const

beforeEach(() => {
  apiFetch.mockReset().mockResolvedValue({})
})

describe('reactivateOperatorAction', () => {
  it('names a tax ID another verified business already holds', async () => {
    apiFetch.mockRejectedValue(new ApiError('taken', 409, undefined, 'TAX_ID_ALREADY_VERIFIED'))
    expect(await reactivateOperatorAction(idle, form('op1'))).toEqual({
      ok: false,
      errorKey: 'errors.taxIdAlreadyVerified',
    })
  })

  it('keeps any other conflict generic, with the API message as detail', async () => {
    apiFetch.mockRejectedValue(new ApiError('Operator is archived', 409, undefined, 'OTHER'))
    expect(await reactivateOperatorAction(idle, form('op1'))).toEqual({
      ok: false,
      errorKey: 'errors.genericError',
      detail: 'Operator is archived',
    })
  })

  it('posts to the reactivate endpoint and succeeds', async () => {
    expect(await reactivateOperatorAction(idle, form('op1'))).toEqual({ ok: true })
    expect(apiFetch).toHaveBeenCalledWith('/admin/operators/op1/reactivate', { method: 'POST' })
  })
})

describe('verifyOperatorAction', () => {
  it('posts to the verify endpoint and succeeds', async () => {
    expect(await verifyOperatorAction(idle, form('op1'))).toEqual({ ok: true })
    expect(apiFetch).toHaveBeenCalledWith('/admin/operators/op1/verify', { method: 'POST' })
  })

  it('maps a 403 to the verify-specific refusal', async () => {
    apiFetch.mockRejectedValue(new ApiError('no', 403))
    expect(await verifyOperatorAction(idle, form('op1'))).toEqual({
      ok: false,
      errorKey: 'errors.verifyForbidden',
    })
  })

  it('names a tax ID another verified business already holds', async () => {
    apiFetch.mockRejectedValue(new ApiError('taken', 409, undefined, 'TAX_ID_ALREADY_VERIFIED'))
    expect(await verifyOperatorAction(idle, form('op1'))).toEqual({
      ok: false,
      errorKey: 'errors.taxIdAlreadyVerified',
    })
  })
})

describe('operator id guard', () => {
  it('refuses an id that would change the API path, before any call', async () => {
    for (const id of ['../../admin/system-flags/billing?x=', 'a/b', '']) {
      expect(await verifyOperatorAction(idle, form(id))).toEqual({
        ok: false,
        errorKey: 'errors.invalidOperator',
      })
    }
    expect(await verifyOperatorAction(idle, new FormData())).toEqual({
      ok: false,
      errorKey: 'errors.invalidOperator',
    })
    expect(apiFetch).not.toHaveBeenCalled()
  })
})
