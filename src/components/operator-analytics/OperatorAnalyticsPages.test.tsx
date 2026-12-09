// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider, createTranslator } from 'next-intl'
import { Children, cloneElement, isValidElement } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as ApiModule from '@/lib/api'
import type { AnalyticsSection, MyAnalyticsAccess } from '@spark/types'
import messages from '../../../messages/en.json'

const mocks = vi.hoisted(() => ({
  apiFetch: vi.fn(),
  apiResponse: vi.fn(),
  listFacilities: vi.fn(),
  requireSession: vi.fn(),
  getActiveSession: vi.fn(),
}))

vi.mock('next-intl/server', () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: 'en', messages, namespace: namespace as 'operatorAnalytics' }),
  getLocale: async () => 'en',
}))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/dashboard/me/activity',
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))
vi.mock('@/components/DashboardLoading', () => ({
  useDashboardLoading: () => ({ setLoading: vi.fn() }),
}))
vi.mock('@/lib/dal', () => ({
  requireSession: mocks.requireSession,
  buildQuery: (base: string, params: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === '' || value === 0) continue
      sp.set(key, String(value))
    }
    const qs = sp.toString()
    return qs ? `${base}?${qs}` : base
  },
}))
vi.mock('@/lib/session', () => ({ getActiveSession: mocks.getActiveSession }))
vi.mock('@/lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof ApiModule>()),
  apiFetch: mocks.apiFetch,
  apiResponse: mocks.apiResponse,
  listFacilities: mocks.listFacilities,
}))
vi.mock('@/components/insights/AlertsSection', () => ({ AlertsSection: () => null }))

import { PlanGateProvider } from '@/components/PlanGate'
import { ApiError } from '@/lib/api'
import { loadMoreAuditAction } from '@/lib/operator-analytics-actions'
import { GET as exportAudit } from '@/app/(dashboard)/dashboard/team/activity/export/route'
import InsightsPage from '@/app/(dashboard)/dashboard/insights/page'
import MyActivityPage from '@/app/(dashboard)/dashboard/me/activity/page'
import RatingsPage from '@/app/(dashboard)/dashboard/ratings/page'
import TeamActivityPage from '@/app/(dashboard)/dashboard/team/activity/page'

/**
 * Runs the async server components of a tree, as the framework would, and leaves the sync ones
 * for the test renderer. Everything below the page is then really executed against mocked HTTP.
 */
async function resolveServer(node: ReactNode): Promise<ReactNode> {
  if (Array.isArray(node)) return Promise.all(node.map(resolveServer))
  if (!isValidElement(node)) return node
  const element = node as ReactElement<{ children?: ReactNode }>
  if (typeof element.type === 'function' && element.type.constructor.name === 'AsyncFunction') {
    const run = element.type as unknown as (props: unknown) => Promise<ReactNode>
    return resolveServer(await run(element.props))
  }
  const children = element.props.children
  if (children === undefined) return element
  const resolved = await Promise.all(Children.toArray(children).map(resolveServer))
  return cloneElement(element, undefined, ...resolved)
}

async function renderPage(page: Promise<ReactNode>) {
  const ui = await resolveServer(await page)
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <PlanGateProvider billingEnabled>{ui}</PlanGateProvider>
    </NextIntlClientProvider>,
  )
}

const entry = (
  memberRole: 'ADMIN' | 'STAFF',
  visible: AnalyticsSection[],
  operatorId = 'op1',
): MyAnalyticsAccess['operators'][number] => ({
  operatorId,
  operatorName: `Operator ${operatorId}`,
  memberRole,
  visible,
})

const zero = {
  checkIns: 0,
  checkOuts: 0,
  cancellations: 0,
  refunds: 0,
  reviewReplies: 0,
  facilityEdits: 0,
  tariffEdits: 0,
}
const RANGE = { from: '2026-11-09T00:00:00.000Z', to: '2026-12-10T00:00:00.000Z' }
const engagement = { impressions: 10, detailViews: 5, routeRequests: 2, saves: 1, bookings: 1 }

let access: MyAnalyticsAccess
let requested: string[]

function route(path: string): unknown {
  if (path === '/operator-analytics/access') return access
  if (path.startsWith('/operator-analytics/me/audit')) {
    return { items: [], nextCursor: null }
  }
  if (path.startsWith('/operator-analytics/me?')) {
    return {
      operatorId: 'op1',
      range: RANGE,
      counts: { ...zero, checkIns: 3 },
      total: 3,
      series: [{ day: '2026-12-08', ...zero, checkIns: 3 }],
      lastActiveAt: null,
    }
  }
  if (path.startsWith('/operator-analytics/team?')) {
    return {
      operatorId: 'op1',
      range: RANGE,
      totals: { ...zero, checkIns: 3 },
      series: [],
      members: [
        {
          userId: 'u1',
          name: 'Eleni Papadaki',
          memberRole: 'STAFF',
          counts: zero,
          total: 0,
          lastActiveAt: null,
        },
      ],
    }
  }
  if (path.startsWith('/operator-analytics/audit')) return { items: [], nextCursor: null }
  if (path.startsWith('/operators/')) return []
  if (path.startsWith('/operator-insights/portfolio')) {
    return {
      operatorId: 'op1',
      days: 30,
      generatedAt: '2026-12-09T10:00:00.000Z',
      totals: engagement,
      previous: engagement,
      series: [{ day: '2026-12-08', ...engagement }],
      facilities: [
        {
          facilityId: 'f1',
          facilityName: 'Harbour Deck',
          ...engagement,
          ratingAverage: 4,
          ratingCount: 3,
        },
      ],
    }
  }
  throw new Error(`unexpected request ${path}`)
}

beforeEach(() => {
  requested = []
  access = { operators: [entry('STAFF', ['myActivity', 'ratings', 'facilityInsights'])] }
  mocks.apiFetch.mockReset().mockImplementation(async (path: string) => {
    requested.push(path)
    return route(path)
  })
  mocks.apiResponse.mockReset()
  mocks.listFacilities.mockReset().mockResolvedValue({
    items: [{ id: 'f1', name: 'Harbour Deck', kind: 'BUSINESS' }],
  })
  mocks.requireSession.mockReset().mockResolvedValue({ user: { role: 'operator_staff' } })
  mocks.getActiveSession.mockReset().mockResolvedValue({ user: { role: 'operator_staff' } })
})

afterEach(() => cleanup())

const asOwner = () => {
  mocks.requireSession.mockResolvedValue({ user: { role: 'operator_admin' } })
  mocks.getActiveSession.mockResolvedValue({ user: { role: 'operator_admin' } })
}

const teamOrAuditRequests = () =>
  requested.filter((path) => /^\/operator-analytics\/(team|audit)/.test(path))

describe('a staff session', () => {
  it('is turned away from the team activity page without any analytics request for the team', async () => {
    access = { operators: [entry('STAFF', ['teamPerformance', 'teamAudit', 'myActivity'])] }
    await expect(TeamActivityPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      'redirect:/dashboard',
    )
    expect(teamOrAuditRequests()).toEqual([])
    expect(requested).not.toContain('/operator-analytics/access')
  })

  it('reads only its own activity on every tab of the personal page', async () => {
    await renderPage(MyActivityPage({ searchParams: Promise.resolve({}) }))
    await renderPage(MyActivityPage({ searchParams: Promise.resolve({ tab: 'log' }) }))

    expect(requested.filter((path) => path !== '/operator-analytics/access')).toEqual([
      expect.stringMatching(/^\/operator-analytics\/me\?from=[^&]+&to=[^&]+&operatorId=op1$/),
      expect.stringMatching(/^\/operator-analytics\/me\/audit\?operatorId=op1&limit=25$/),
    ])
    expect(teamOrAuditRequests()).toEqual([])
    expect(screen.queryByText('Team members')).toBeNull()
  })

  it('cannot widen the personal feed to a member by hand', async () => {
    await renderPage(
      MyActivityPage({ searchParams: Promise.resolve({ tab: 'log', actorId: 'someone-else' }) }),
    )
    const feed = requested.find((path) => path.startsWith('/operator-analytics/me/audit'))
    expect(feed).not.toContain('actorId')
    expect(teamOrAuditRequests()).toEqual([])
    expect(screen.queryByLabelText('Filter by member')).toBeNull()
  })

  it('is refused the team feed by the load-more action and the export route before any request', async () => {
    access = { operators: [entry('STAFF', ['teamAudit', 'myActivity'])] }
    expect(await loadMoreAuditAction({ scope: 'team', cursor: 'c1' })).toEqual({
      ok: false,
      reason: 'forbidden',
    })
    const response = await exportAudit(
      new Request('http://localhost/dashboard/team/activity/export'),
    )
    expect(response.status).toBe(403)
    expect(requested).toEqual([])
    expect(mocks.apiResponse).not.toHaveBeenCalled()
  })

  it('pages its own feed through the personal route', async () => {
    mocks.apiFetch.mockImplementation(async (path: string) => {
      requested.push(path)
      return path === '/operator-analytics/access' ? access : { items: [], nextCursor: null }
    })
    const result = await loadMoreAuditAction({
      scope: 'me',
      cursor: 'c1',
      filters: { actorId: 'someone-else', action: 'booking.cancelled' },
    })
    expect(result).toEqual({ ok: true, page: { items: [], nextCursor: null } })
    expect(requested).toContain(
      '/operator-analytics/me/audit?operatorId=op1&action=booking.cancelled&cursor=c1',
    )
    expect(teamOrAuditRequests()).toEqual([])
  })

  it('is sent away from the personal page when the plan does not serve it', async () => {
    access = { operators: [entry('STAFF', ['ratings'])] }
    await expect(MyActivityPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      'redirect:/dashboard',
    )
    expect(requested).toEqual(['/operator-analytics/access'])
  })
})

describe('an owner session', () => {
  beforeEach(asOwner)

  it('sees team performance with the members', async () => {
    access = { operators: [entry('ADMIN', ['teamPerformance', 'teamAudit'])] }
    await renderPage(TeamActivityPage({ searchParams: Promise.resolve({}) }))
    expect(screen.getByRole('heading', { name: 'Team activity' })).toBeInTheDocument()
    expect(screen.getByText('Eleni Papadaki')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Activity log' })).toHaveAttribute(
      'href',
      '/dashboard/team/activity?tab=log',
    )
  })

  it('sees the filterable log with the export for the same filters', async () => {
    access = { operators: [entry('ADMIN', ['teamPerformance', 'teamAudit'])] }
    await renderPage(
      TeamActivityPage({
        searchParams: Promise.resolve({ tab: 'log', actorId: 'u1', from: '2026-12-01' }),
      }),
    )
    expect(requested).toContain(
      `/operator-analytics/audit?operatorId=op1&actorId=u1&from=2026-12-01T00%3A00%3A00.000Z&limit=25`,
    )
    expect(screen.getByRole('link', { name: /Export CSV/ })).toHaveAttribute(
      'href',
      '/dashboard/team/activity/export?operatorId=op1&actorId=u1&from=2026-12-01',
    )
  })

  it('shows only the tabs the plan serves', async () => {
    access = { operators: [entry('ADMIN', ['teamAudit'])] }
    await renderPage(TeamActivityPage({ searchParams: Promise.resolve({ tab: 'performance' }) }))
    expect(screen.queryByRole('navigation', { name: 'Team activity sections' })).toBeNull()
    expect(requested.some((path) => path.startsWith('/operator-analytics/team?'))).toBe(false)
    expect(requested.some((path) => path.startsWith('/operator-analytics/audit'))).toBe(true)
  })

  it('is sent away when the plan serves neither team section', async () => {
    access = { operators: [entry('ADMIN', ['ratings'])] }
    await expect(TeamActivityPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      'redirect:/dashboard',
    )
  })

  it('takes the operator from the query when the caller belongs to several', async () => {
    access = {
      operators: [entry('ADMIN', ['teamAudit'], 'op1'), entry('ADMIN', ['teamAudit'], 'op2')],
    }
    await renderPage(
      TeamActivityPage({ searchParams: Promise.resolve({ tab: 'log', operatorId: 'op2' }) }),
    )
    expect(requested).toContain('/operator-analytics/audit?operatorId=op2&limit=25')
  })

  it('relays the export with the filters and a safe file name', async () => {
    mocks.apiResponse.mockResolvedValue(
      new Response('id,action\n', {
        headers: { 'content-disposition': 'attachment; filename="../evil.csv"' },
      }),
    )
    const response = await exportAudit(
      new Request('http://localhost/dashboard/team/activity/export?operatorId=op1&to=2026-12-03'),
    )
    expect(response.status).toBe(200)
    expect(mocks.apiResponse).toHaveBeenCalledWith(
      '/operator-analytics/audit/export?operatorId=op1&to=2026-12-04T00%3A00%3A00.000Z',
    )
    expect(response.headers.get('content-disposition')).toBe(
      'attachment; filename="activity-log.csv"',
    )
    expect(await response.text()).toBe('id,action\n')
  })
})

describe('the insights page', () => {
  beforeEach(asOwner)

  const params = (over: Record<string, string> = {}) => Promise.resolve(over)

  it('offers All facilities and renders the portfolio from it', async () => {
    access = { operators: [entry('ADMIN', ['facilityInsights', 'portfolio'])] }
    await renderPage(InsightsPage({ searchParams: params({ facilityId: 'all' }) }))
    const select = screen.getByRole('combobox', { name: 'Car park' })
    expect(within(select).getByRole('option', { name: 'All facilities' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Car parks ranked' })).toBeInTheDocument()
    expect(requested).toContain('/operator-insights/portfolio?days=30&operatorId=op1')
  })

  it('shows the upsell where a plan without advanced insights would see the portfolio', async () => {
    access = { operators: [entry('ADMIN', ['facilityInsights', 'portfolio'])] }
    mocks.apiFetch.mockImplementation(async (path: string) => {
      requested.push(path)
      if (path.startsWith('/operator-insights/portfolio')) {
        throw new ApiError('no', 403, undefined, 'SUBSCRIPTION_FEATURE_REQUIRED')
      }
      return route(path)
    })
    await renderPage(InsightsPage({ searchParams: params({ facilityId: 'all' }) }))
    expect(screen.getByRole('heading', { name: 'Portfolio insights' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Car parks ranked' })).toBeNull()
  })

  it('does not offer the portfolio when the section is not served', async () => {
    access = { operators: [entry('ADMIN', ['facilityInsights'])] }
    mocks.apiFetch.mockImplementation(async (path: string) => {
      requested.push(path)
      if (path.startsWith('/operator-insights/overview')) {
        throw new Error('stop after the selection')
      }
      return route(path)
    })
    await expect(InsightsPage({ searchParams: params({ facilityId: 'all' }) })).rejects.toThrow(
      'stop after the selection',
    )
    expect(requested.some((path) => path.startsWith('/operator-insights/portfolio'))).toBe(false)
  })

  it('shows only the portfolio, without a facility list, when facility insights are not served', async () => {
    access = { operators: [entry('ADMIN', ['portfolio'])] }
    await renderPage(InsightsPage({ searchParams: params() }))
    expect(screen.getByRole('heading', { name: 'Car parks ranked' })).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Car park' })).toBeNull()
    expect(mocks.listFacilities).not.toHaveBeenCalled()
  })

  it('leaves for the overview when neither insights section is served', async () => {
    access = { operators: [entry('ADMIN', ['ratings'])] }
    await expect(InsightsPage({ searchParams: params() })).rejects.toThrow('redirect:/dashboard')
  })
})

describe('the ratings page', () => {
  it('leaves for the overview when ratings are not served', async () => {
    access = { operators: [entry('STAFF', ['facilityInsights'])] }
    await expect(RatingsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      'redirect:/dashboard',
    )
  })
})
