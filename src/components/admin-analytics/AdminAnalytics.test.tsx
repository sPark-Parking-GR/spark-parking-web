// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider, createTranslator } from 'next-intl'
import type {
  AdminEngagementStats,
  AdminFacilityStats,
  AdminSearchStats,
  AdminSubscriptionStats,
  AdminUserStats,
  EngagementCounts,
  PlatformActivityCounts,
} from '@spark/types'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../messages/en.json'

const api = vi.hoisted(() => ({
  users: vi.fn(),
  facilities: vi.fn(),
  engagement: vi.fn(),
  subscriptions: vi.fn(),
  search: vi.fn(),
  summary: vi.fn(),
  series: vi.fn(),
  top: vi.fn(),
  features: vi.fn(),
}))

vi.mock('next-intl/server', () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: 'en', messages, namespace: namespace as 'adminAnalytics' }),
}))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/admin/analytics',
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    className,
    ...rest
  }: {
    href: string
    children: React.ReactNode
    className?: string
  }) => (
    <a href={href} className={className} {...rest}>
      {children}
    </a>
  ),
}))
vi.mock('@/lib/admin-analytics-api', () => ({
  getAdminUserStats: api.users,
  getAdminFacilityStats: api.facilities,
  getAdminEngagementStats: api.engagement,
  getAdminSubscriptionStats: api.subscriptions,
  getAdminSearchStats: api.search,
}))
vi.mock('@/lib/analytics-api', () => ({
  getAnalyticsSummary: api.summary,
  getRevenueSeries: api.series,
  getTopFacilities: api.top,
}))
vi.mock('@/lib/system-flags-api', () => ({ getSystemFeatures: api.features }))

import { ApiError } from '@/lib/api'
import { resolveRange } from '@/lib/date-range'
import { AnalyticsTabBody } from './AnalyticsTabBody'
import { EngagementView } from './EngagementView'
import { FacilitiesView } from './FacilitiesView'
import { OverviewView } from './OverviewView'
import { RevenueView } from './RevenueView'
import { SearchView } from './SearchView'
import { SubscriptionsView } from './SubscriptionsView'
import { UsersView } from './UsersView'

const counts = (over: Partial<EngagementCounts> = {}): EngagementCounts => ({
  impressions: 0,
  detailViews: 0,
  routeRequests: 0,
  saves: 0,
  bookings: 0,
  ...over,
})

const activity = (over: Partial<PlatformActivityCounts> = {}): PlatformActivityCounts => ({
  searches: 0,
  searchesZeroResults: 0,
  autocompleteQueries: 0,
  routeRequests: 0,
  etaBatchRequests: 0,
  navStarts: 0,
  mobileSignUps: 0,
  activeRidersDaily: 0,
  activeRidersWeekly: 0,
  activeRidersMonthly: 0,
  ...over,
})

const RANGE = { from: '2026-11-09T00:00:00.000Z', to: '2026-12-10T00:00:00.000Z' }

const USERS: AdminUserStats = {
  range: RANGE,
  riders: {
    total: 1200,
    byStatus: { ACTIVE: 1000, SUSPENDED: 150, MYSTERY: 50 },
    emailVerified: 600,
    newInRange: 150,
    newInPreviousRange: 100,
  },
  activeRiders: { daily: 40, weekly: 210, monthly: 480 },
  signUpSeries: [
    { day: '2026-12-01', value: 4 },
    { day: '2026-12-02', value: 6 },
  ],
  activeSeries: [
    { day: '2026-12-01', value: 30 },
    { day: '2026-12-02', value: 35 },
  ],
  portalAccounts: { byRole: { operator_admin: 12, platform_admin: 2 } },
  operators: { total: 14, byStatus: { VERIFIED: 10, PENDING: 4 }, newInRange: 3 },
}

const FACILITIES: AdminFacilityStats = {
  range: RANGE,
  total: 320,
  byKind: { BUSINESS: 40, FREE_PUBLIC: 250, RESTRICTED: 30 },
  published: 300,
  unpublished: 20,
  claimed: 25,
  unclaimed: 15,
  reports: { open: 7, createdInRange: 11 },
  votes: { up: 90, down: 10, castInRange: 33 },
  parkingSessions: { inRange: 55, byOutcome: { PARKED: 40, FULL: 10, ABANDONED: 5 } },
}

const ENGAGEMENT: AdminEngagementStats = {
  range: RANGE,
  totals: counts({
    impressions: 5000,
    detailViews: 800,
    routeRequests: 300,
    saves: 40,
    bookings: 9,
  }),
  previous: counts({ impressions: 4000, detailViews: 800, routeRequests: 0 }),
  series: [
    { day: '2026-12-01', ...counts({ impressions: 100 }) },
    { day: '2026-12-02', ...counts({ impressions: 150 }) },
  ],
  byKind: { BUSINESS: counts({ impressions: 3000 }), FREE_PUBLIC: counts({ impressions: 2000 }) },
  topFacilities: [
    {
      facilityId: 'f1',
      facilityName: 'Agora Garage',
      kind: 'BUSINESS',
      operatorName: 'Acme Parking',
      ...counts({ impressions: 900, detailViews: 120 }),
    },
  ],
}

const side = (over: Partial<AdminSubscriptionStats['operator']> = {}) => ({
  byStatus: { ACTIVE: 8, TRIALING: 2 },
  newInRange: 3,
  cancelledInRange: 1,
  trialConversions: 2,
  monthlyRecurringCents: 24_900,
  byPlan: [{ planId: 'p1', planName: 'Pro', active: 8, trialing: 2 }],
  ...over,
})

const SUBSCRIPTIONS: AdminSubscriptionStats = {
  range: RANGE,
  currency: 'EUR',
  operator: side(),
  driver: side({ byPlan: [], byStatus: {}, monthlyRecurringCents: 0 }),
}

const SEARCH: AdminSearchStats = {
  range: RANGE,
  totals: activity({
    searches: 9000,
    searchesZeroResults: 300,
    routeRequests: 700,
    navStarts: 120,
  }),
  previous: activity({ searches: 6000, routeRequests: 700 }),
  series: [
    { day: '2026-12-01', ...activity({ searches: 300 }) },
    { day: '2026-12-02', ...activity({ searches: 320 }) },
  ],
  navSdk: { monthlyCap: 1000, usedThisMonth: 420 },
  heatmap: [
    { geohash: 'sv8wrx', lat: 37.9755, lng: 23.7348, searches: 500, zeroResults: 50 },
    { geohash: 'sv8wrw', lat: 37.9701, lng: 23.7201, searches: 300, zeroResults: 0 },
  ],
}

function renderUi(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  )
}

beforeEach(() => {
  for (const fn of Object.values(api)) fn.mockReset()
  api.features.mockResolvedValue({ billing: false })
})
afterEach(cleanup)

describe('UsersView', () => {
  it('shows the headline figures, delta and breakdowns', () => {
    renderUi(<UsersView stats={USERS} />)
    expect(screen.getByText('Riders')).toBeInTheDocument()
    expect(screen.getByText('1,200')).toBeInTheDocument()
    expect(screen.getByText(/\+50%/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Riders by status' })).toBeInTheDocument()
    expect(screen.getByText('Operator owner')).toBeInTheDocument()
    expect(screen.getByText('MYSTERY')).toBeInTheDocument()
    expect(screen.getByText('14 operators, 3 new in this period')).toBeInTheDocument()
  })

  it('says so when there is nothing to break down', () => {
    renderUi(
      <UsersView
        stats={{
          ...USERS,
          riders: { ...USERS.riders, byStatus: {} },
          signUpSeries: [],
          activeSeries: [],
        }}
      />,
    )
    expect(screen.getAllByText('Nothing to show yet').length).toBeGreaterThan(0)
  })

  it('offers the chart data as a table', async () => {
    renderUi(<UsersView stats={USERS} />)
    await userEvent.click(screen.getAllByRole('button', { name: 'Table' })[0]!)
    expect(screen.getByRole('table', { name: 'Sign-ups' })).toBeInTheDocument()
  })
})

describe('FacilitiesView', () => {
  it('shows kinds, publication, claims, votes and outcomes', () => {
    renderUi(<FacilitiesView stats={FACILITIES} />)
    expect(screen.getByText('320')).toBeInTheDocument()
    expect(screen.getByText('20 unpublished')).toBeInTheDocument()
    expect(screen.getByText('15 unclaimed')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Parking outcomes' })).toBeInTheDocument()
    expect(screen.getByText('Found full')).toBeInTheDocument()
    expect(screen.getByText('Free public')).toBeInTheDocument()
  })

  it('copes with an empty catalogue', () => {
    renderUi(
      <FacilitiesView
        stats={{
          ...FACILITIES,
          total: 0,
          byKind: {},
          published: 0,
          unpublished: 0,
          claimed: 0,
          unclaimed: 0,
          votes: { up: 0, down: 0, castInRange: 0 },
          parkingSessions: { inRange: 0, byOutcome: {} },
        }}
      />,
    )
    expect(screen.getAllByText('Nothing to show yet')).toHaveLength(5)
  })
})

describe('EngagementView', () => {
  const kindItems = [
    { href: '/admin/analytics?tab=engagement', label: 'All kinds', active: true },
    { href: '/admin/analytics?tab=engagement&kind=BUSINESS', label: 'Business', active: false },
  ]

  it('shows totals against the previous period, the by-kind table and the top facilities', () => {
    renderUi(<EngagementView stats={ENGAGEMENT} kindItems={kindItems} />)
    expect(screen.getByText('5,000')).toBeInTheDocument()
    expect(screen.getByText(/\+25%/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'All kinds' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Business' })).toHaveAttribute(
      'href',
      '/admin/analytics?tab=engagement&kind=BUSINESS',
    )
    expect(screen.getByText('Agora Garage')).toBeInTheDocument()
    expect(screen.getByText('Acme Parking')).toBeInTheDocument()
  })

  it('shows empty states for the tables', () => {
    renderUi(
      <EngagementView
        stats={{ ...ENGAGEMENT, byKind: {}, topFacilities: [], series: [] }}
        kindItems={kindItems}
      />,
    )
    expect(screen.getByText('No engagement yet')).toBeInTheDocument()
    expect(screen.getByText('No facilities ranked yet')).toBeInTheDocument()
  })
})

describe('SubscriptionsView', () => {
  it('shows operator and driver side by side', () => {
    renderUi(<SubscriptionsView stats={SUBSCRIPTIONS} />)
    expect(screen.getByRole('heading', { name: 'Operators' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Drivers' })).toBeInTheDocument()
    expect(screen.getByText('€249.00')).toBeInTheDocument()
    expect(screen.getByText('Pro')).toBeInTheDocument()
    expect(screen.getByText('No plans in use')).toBeInTheDocument()
  })
})

describe('SearchView', () => {
  it('ranks the hotspots and shows the Nav SDK meter without a warning under 80%', () => {
    renderUi(<SearchView stats={SEARCH} />)
    expect(screen.getByRole('meter', { name: 'Navigation SDK usage' })).toHaveAttribute(
      'aria-valuenow',
      '420',
    )
    expect(screen.queryByText('Close to the monthly cap')).not.toBeInTheDocument()
    const rows = within(screen.getByRole('table')).getAllByRole('row')
    expect(within(rows[1]!).getByText('sv8wrx')).toBeInTheDocument()
    expect(within(rows[1]!).getByText('10%')).toBeInTheDocument()
  })

  it('warns from 80% of the cap', () => {
    renderUi(<SearchView stats={{ ...SEARCH, navSdk: { monthlyCap: 1000, usedThisMonth: 800 } }} />)
    expect(screen.getByText('Close to the monthly cap')).toBeInTheDocument()
  })

  it('shows an empty heatmap state', () => {
    renderUi(<SearchView stats={{ ...SEARCH, heatmap: [] }} />)
    expect(screen.getByText('No search demand yet')).toBeInTheDocument()
  })
})

describe('OverviewView', () => {
  const href = (tab: string) => `/admin/analytics?tab=${tab}`

  it('composes the headline tiles and links each to its tab', () => {
    renderUi(
      <OverviewView
        tabHref={href}
        data={{
          users: { ok: true, data: USERS },
          facilities: { ok: true, data: FACILITIES },
          engagement: { ok: true, data: ENGAGEMENT },
          subscriptions: { ok: true, data: SUBSCRIPTIONS },
          search: { ok: true, data: SEARCH },
        }}
      />,
    )
    expect(screen.getByText('420 / 1,000')).toBeInTheDocument()
    expect(screen.getByText('€249.00 per month')).toBeInTheDocument()
    expect(screen.getByText('of 320 facilities')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Impressions' })).toHaveAttribute(
      'href',
      '/admin/analytics?tab=engagement',
    )
  })

  it('fails one tile group without taking down the rest', () => {
    renderUi(
      <OverviewView
        tabHref={href}
        data={{
          users: { ok: false, error: new Error('down') },
          facilities: { ok: true, data: FACILITIES },
          engagement: { ok: true, data: ENGAGEMENT },
          subscriptions: { ok: true, data: SUBSCRIPTIONS },
          search: { ok: true, data: SEARCH },
        }}
      />,
    )
    expect(screen.getAllByText("Couldn't load")).toHaveLength(3)
    expect(screen.getByText('of 320 facilities')).toBeInTheDocument()
  })
})

describe('RevenueView', () => {
  const summary = {
    range: RANGE,
    currency: 'EUR',
    grossRevenueCents: 0,
    refundedCents: 0,
    netRevenueCents: 0,
    bookingCount: 0,
    averageTicketCents: 0,
    occupancy: { bookedSlotMinutes: 0, capacitySlotMinutes: 0, ratio: 0 },
  }

  it('says bookings are disabled while billing is off, and still renders', () => {
    renderUi(
      <RevenueView
        summary={summary}
        series={null}
        topFacilities={null}
        error={null}
        billingEnabled={false}
      />,
    )
    expect(screen.getByText('Bookings are disabled in production')).toBeInTheDocument()
    expect(screen.getByText('No revenue data yet')).toBeInTheDocument()
  })

  it('omits the notice when billing is on and shows an error state on failure', () => {
    renderUi(
      <RevenueView
        summary={null}
        series={null}
        topFacilities={null}
        error="unknown"
        billingEnabled
      />,
    )
    expect(screen.queryByText('Bookings are disabled in production')).not.toBeInTheDocument()
    expect(screen.getAllByRole('alert')).toHaveLength(2)
  })
})

describe('AnalyticsTabBody', () => {
  const range = resolveRange('30d', new Date('2026-12-09T10:00:00Z'))
  const hrefFor = (change: { tab?: string; kind?: string | null }) =>
    `/admin/analytics?tab=${change.tab ?? 'x'}&kind=${change.kind ?? ''}`

  async function body(tab: Parameters<typeof AnalyticsTabBody>[0]['tab'], kind?: 'BUSINESS') {
    return renderUi(await AnalyticsTabBody({ tab, range, kind, hrefFor }))
  }

  it('renders the users tab from the API', async () => {
    api.users.mockResolvedValue(USERS)
    await body('users')
    expect(api.users).toHaveBeenCalledWith({
      from: range.from.toISOString(),
      to: range.to.toISOString(),
    })
    expect(screen.getByText('1,200')).toBeInTheDocument()
  })

  it('keeps the tab and shows a retryable error when its endpoint fails', async () => {
    api.facilities.mockRejectedValue(new Error('boom'))
    await body('facilities')
    expect(screen.getByRole('heading', { name: 'Facilities' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load these figures")
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })

  it('passes the kind filter to engagement and marks it active', async () => {
    api.engagement.mockResolvedValue(ENGAGEMENT)
    await body('engagement', 'BUSINESS')
    expect(api.engagement).toHaveBeenCalledWith(expect.anything(), 'BUSINESS')
    expect(screen.getByRole('link', { name: 'Business' })).toHaveAttribute('aria-current', 'page')
  })

  it('loads the overview tiles independently', async () => {
    api.users.mockRejectedValue(new Error('boom'))
    api.facilities.mockResolvedValue(FACILITIES)
    api.engagement.mockResolvedValue(ENGAGEMENT)
    api.subscriptions.mockResolvedValue(SUBSCRIPTIONS)
    api.search.mockResolvedValue(SEARCH)
    await body('overview')
    expect(screen.getAllByText("Couldn't load")).toHaveLength(3)
    expect(screen.getByText('420 / 1,000')).toBeInTheDocument()
  })

  it('leaves for the sign-in page when the session is gone', async () => {
    const { AuthRequiredError } = await import('@/lib/api')
    api.search.mockRejectedValue(new AuthRequiredError())
    await expect(AnalyticsTabBody({ tab: 'search', range, hrefFor })).rejects.toThrow(
      'redirect:/login',
    )
  })

  it('reports a currency mix on the revenue tab and the billing flag', async () => {
    api.summary.mockRejectedValue(new ApiError('mixed', 422))
    api.series.mockResolvedValue({})
    api.top.mockResolvedValue({})
    await body('revenue')
    expect(screen.getByText('Bookings are disabled in production')).toBeInTheDocument()
    expect(screen.getAllByText(/mixes multiple currencies/)).toHaveLength(2)
  })
})
