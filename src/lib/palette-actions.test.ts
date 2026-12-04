import { beforeEach, describe, expect, it, vi } from 'vitest'

const listFacilities = vi.fn()
const listUsers = vi.fn()
const getOperators = vi.fn()
const getActiveSession = vi.fn()

vi.mock('./api', () => {
  class AuthRequiredError extends Error {}
  return {
    AuthRequiredError,
    listFacilities: (...args: unknown[]) => listFacilities(...args),
  }
})
vi.mock('./identity-api', () => ({ listUsers: (...args: unknown[]) => listUsers(...args) }))
vi.mock('./operator-api', () => ({ getOperators: () => getOperators() }))
vi.mock('./session', () => ({ getActiveSession: () => getActiveSession() }))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
}))

import { AuthRequiredError } from './api'
import { searchPaletteRecords } from './palette-actions'

function sessionAs(role: string | null) {
  getActiveSession.mockResolvedValue(
    role === null ? {} : { user: { id: 'u1', email: 'a@b.co', role, emailVerified: true } },
  )
}

const facility = {
  id: 'f1',
  name: 'Harbour Garage',
  address: '1 Pier St',
  totalCapacity: 40,
  operatorId: 'o1',
  operatorName: 'Harbour Parking',
  createdAt: '2026-01-01T00:00:00Z',
}

const user = {
  id: 'u9',
  email: 'nina@example.com',
  displayName: 'Nina Harbour',
  role: 'OPERATOR_ADMIN',
  lifecycleStatus: 'ACTIVE',
  memberships: [{ operatorId: 'o1', operatorName: 'Harbour Parking', role: 'ADMIN' }],
  createdAt: '2026-01-01T00:00:00Z',
}

function operator(id: string, name: string) {
  return { id, name, status: 'VERIFIED', facilityCount: 1, memberCount: 2, createdAt: '' }
}

beforeEach(() => {
  for (const mock of [listFacilities, listUsers, getOperators, getActiveSession]) mock.mockReset()
  listFacilities.mockResolvedValue({ items: [facility], total: 1, skip: 0, take: 5 })
  listUsers.mockResolvedValue({ items: [user], total: 1, skip: 0, take: 5 })
  getOperators.mockResolvedValue([operator('o1', 'Harbour Parking'), operator('o2', 'Citypark')])
})

function apiCalls(): number {
  return (
    listFacilities.mock.calls.length + listUsers.mock.calls.length + getOperators.mock.calls.length
  )
}

describe('query validation', () => {
  it.each([[undefined], [42], [''], ['h'], ['  h  '], ['x'.repeat(81)], [{ q: 'harbour' }]])(
    'rejects %j without reading the session or calling the API',
    async (query) => {
      sessionAs('super_admin')
      await expect(searchPaletteRecords(query)).resolves.toEqual({ ok: false, error: 'invalid' })
      expect(getActiveSession).not.toHaveBeenCalled()
      expect(apiCalls()).toBe(0)
    },
  )

  it('trims the query before searching', async () => {
    sessionAs('operator_admin')
    await searchPaletteRecords('  harbour  ')
    expect(listFacilities).toHaveBeenCalledWith({ q: 'harbour', take: 5 })
  })
})

describe('role gate', () => {
  it.each([null, 'guest', 'user', 'operator_staff'])(
    'refuses %s without calling the API',
    async (role) => {
      sessionAs(role)
      await expect(searchPaletteRecords('harbour')).resolves.toEqual({
        ok: false,
        error: 'forbidden',
      })
      expect(apiCalls()).toBe(0)
    },
  )

  it('gives an operator admin only their own facilities, linked to the operator pages', async () => {
    sessionAs('operator_admin')
    const result = await searchPaletteRecords('harbour')

    expect(result).toEqual({
      ok: true,
      records: [
        {
          kind: 'facility',
          id: 'f1',
          label: 'Harbour Garage',
          sub: '1 Pier St',
          href: '/dashboard/facilities/f1',
        },
      ],
    })
    expect(getOperators).not.toHaveBeenCalled()
    expect(listUsers).not.toHaveBeenCalled()
  })

  it('gives a platform admin facilities and operators but never accounts', async () => {
    sessionAs('platform_admin')
    const result = await searchPaletteRecords('harbour')

    expect(listUsers).not.toHaveBeenCalled()
    expect(result).toEqual({
      ok: true,
      records: [
        {
          kind: 'facility',
          id: 'f1',
          label: 'Harbour Garage',
          sub: '1 Pier St',
          href: '/admin/facilities/f1',
        },
        { kind: 'operator', id: 'o1', label: 'Harbour Parking', href: '/admin/operators/o1' },
      ],
    })
  })

  it('adds accounts for a super admin, with nothing beyond name and email', async () => {
    sessionAs('super_admin')
    const result = await searchPaletteRecords('harbour')

    expect(listUsers).toHaveBeenCalledWith({ q: 'harbour', take: 5 })
    expect(result.ok && result.records.find((r) => r.kind === 'user')).toEqual({
      kind: 'user',
      id: 'u9',
      label: 'Nina Harbour',
      sub: 'nina@example.com',
      href: '/admin/users/u9',
    })
  })

  it('labels an account without a display name by its email alone', async () => {
    sessionAs('super_admin')
    listUsers.mockResolvedValue({ items: [{ ...user, displayName: null }], total: 1 })
    const result = await searchPaletteRecords('nina')
    expect(result.ok && result.records.find((r) => r.kind === 'user')).toEqual({
      kind: 'user',
      id: 'u9',
      label: 'nina@example.com',
      href: '/admin/users/u9',
    })
  })
})

describe('operators', () => {
  it('matches names case-insensitively and caps the section', async () => {
    sessionAs('platform_admin')
    getOperators.mockResolvedValue(
      Array.from({ length: 8 }, (_, i) => operator(`o${i}`, `Harbour ${i}`)).concat(
        operator('x', 'Citypark'),
      ),
    )
    const result = await searchPaletteRecords('HARBOUR')
    const operators = result.ok ? result.records.filter((r) => r.kind === 'operator') : []
    expect(operators.map((o) => o.id)).toEqual(['o0', 'o1', 'o2', 'o3', 'o4'])
  })
})

describe('failures', () => {
  it('reports an API failure without leaking it', async () => {
    sessionAs('platform_admin')
    getOperators.mockRejectedValue(new Error('boom'))
    await expect(searchPaletteRecords('harbour')).resolves.toEqual({ ok: false, error: 'failed' })
  })

  it('sends an expired session to sign in', async () => {
    sessionAs('operator_admin')
    listFacilities.mockRejectedValue(new AuthRequiredError())
    await expect(searchPaletteRecords('harbour')).rejects.toThrow('redirect:/login')
  })
})
