// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider, createTranslator } from 'next-intl'
import type { EngagementCounts, InsightsOverview } from '@spark/types'
import { afterEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../messages/en.json'

const replace = vi.fn()

vi.mock('next-intl/server', () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: 'en', messages, namespace: namespace as 'businessInsights' }),
}))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh: vi.fn() }),
  usePathname: () => '/dashboard/insights',
  useSearchParams: () => new URLSearchParams('facilityId=f1'),
}))
vi.mock('@/components/DashboardLoading', () => ({
  useDashboardLoading: () => ({ setLoading: vi.fn() }),
}))
vi.mock('./AlertsSection', () => ({ AlertsSection: () => <div>alerts section</div> }))

import { PlanGateProvider } from '@/components/PlanGate'
import { InsightsView } from './InsightsView'
import { RangeSelector } from './RangeSelector'

const counts = (over: Partial<EngagementCounts> = {}): EngagementCounts => ({
  impressions: 0,
  detailViews: 0,
  routeRequests: 0,
  saves: 0,
  bookings: 0,
  ...over,
})

const UNLOCKED: InsightsOverview = {
  facilityId: 'f1',
  locked: false,
  generatedAt: '2026-12-04T10:00:00.000Z',
  today: counts({ impressions: 120, detailViews: 30, routeRequests: 9, saves: 2, bookings: 1 }),
  yesterday: counts({ impressions: 100, detailViews: 40, routeRequests: 9 }),
  last7: {
    current: counts({ impressions: 840, detailViews: 210, routeRequests: 63, bookings: 7 }),
    previous: counts({ impressions: 600, detailViews: 210, routeRequests: 0 }),
  },
  rating: { average: 4.4, count: 12, newLast30: 3 },
  occupancy: { activeBookings: 6, capacity: 20, ratio: 0.3 },
  series: [
    { day: '2026-12-03', ...counts({ impressions: 80, detailViews: 20, routeRequests: 5 }) },
    { day: '2026-12-04', ...counts({ impressions: 120, detailViews: 30, routeRequests: 9 }) },
  ],
  funnel: { impressions: 840, detailViews: 210, routeRequests: 63, bookings: 7 },
  benchmark: {
    radiusMeters: 3000,
    areaCount: 4,
    areaAvg: counts({ impressions: 50, detailViews: 10, routeRequests: 3, bookings: 1 }),
  },
}

const LOCKED: InsightsOverview = {
  ...UNLOCKED,
  locked: true,
  series: null,
  funnel: null,
  benchmark: null,
  occupancy: null,
}

async function renderView(overview: InsightsOverview) {
  const ui = await InsightsView({
    overview,
    alerts: Promise.resolve({ ok: false, error: null }),
    locale: 'en',
  })
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <PlanGateProvider billingEnabled>{ui}</PlanGateProvider>
    </NextIntlClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  replace.mockReset()
})

describe('InsightsView', () => {
  it('shows the headline tiles with deltas against yesterday and the week before', async () => {
    await renderView(UNLOCKED)
    const tiles = screen.getByRole('region', { name: 'Today so far' })
    const seen = within(tiles).getByText('Seen in search').closest('article') as HTMLElement
    expect(within(seen).getByText('120')).toBeInTheDocument()
    expect(within(seen).getByText('+20%')).toBeInTheDocument()
    expect(within(seen).getByText('Last 7 days: 840')).toBeInTheDocument()
    expect(within(seen).getByText('+40%')).toBeInTheDocument()

    const views = within(tiles).getByText('Spot page views').closest('article') as HTMLElement
    expect(within(views).getByText('−25%')).toBeInTheDocument()
    expect(within(views).getByText('No change')).toBeInTheDocument()

    const routes = within(tiles).getByText('Directions requested').closest('article') as HTMLElement
    expect(within(routes).getByText('New')).toBeInTheDocument()
  })

  it('writes the week as a sentence from the last seven days', async () => {
    await renderView(UNLOCKED)
    expect(
      screen.getByText(
        /appeared in 840 searches, 210 riders opened its page, 63 asked for directions and 7 bookings were started\. That is 40% more searches/,
      ),
    ).toBeInTheDocument()
  })

  it('says so, kindly, when the week was silent', async () => {
    await renderView({ ...UNLOCKED, last7: { current: counts(), previous: counts() } })
    expect(screen.getByText(/has not shown up in searches/)).toBeInTheDocument()
  })

  it('shows the chart, funnel, benchmark, rating and occupancy when unlocked', async () => {
    await renderView(UNLOCKED)
    expect(screen.getByRole('heading', { name: 'Visibility over time' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'From search to booking' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Compared with your area' })).toBeInTheDocument()
    expect(screen.getByText('6 of 20 online spaces booked')).toBeInTheDocument()
    expect(screen.getByText('4.4')).toBeInTheDocument()
    expect(screen.getByText('12 reviews, 3 in the last 30 days.')).toBeInTheDocument()
    expect(screen.getByText('210 · 25%')).toBeInTheDocument()
    expect(screen.queryByText('See which days riders find you')).toBeNull()
  })

  it('swaps the chart for a table', async () => {
    const user = userEvent.setup()
    await renderView(UNLOCKED)
    await user.click(screen.getByRole('button', { name: 'Table' }))
    const table = screen.getByRole('table')
    expect(within(table).getByText('4 Dec 2026')).toBeInTheDocument()
    expect(within(table).getByText('120')).toBeInTheDocument()
  })

  it('replaces the plan-gated sections with concrete pitches when locked, keeping the free ones', async () => {
    await renderView(LOCKED)
    expect(screen.getByText('See which days riders find you')).toBeInTheDocument()
    expect(screen.getByText('See how many riders turn into bookings')).toBeInTheDocument()
    expect(screen.getByText('See how you compare nearby')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Visibility over time' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'From search to booking' })).toBeNull()
    expect(screen.getByRole('region', { name: 'Today so far' })).toBeInTheDocument()
    expect(screen.getByText('alerts section')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Occupancy now' })).toBeNull()
  })

  it('explains an empty benchmark when no peers exist', async () => {
    await renderView({ ...UNLOCKED, benchmark: null })
    expect(screen.getByText(/No other bookable car parks within 3 km/)).toBeInTheDocument()
  })
})

describe('RangeSelector', () => {
  const mount = (locked: boolean) =>
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <RangeSelector active={7} locked={locked} />
      </NextIntlClientProvider>,
    )

  it('offers every range when unlocked and keeps the rest of the query on a change', async () => {
    const user = userEvent.setup()
    mount(false)
    await user.click(screen.getByRole('button', { name: '90 days' }))
    expect(replace).toHaveBeenCalledWith('/dashboard/insights?facilityId=f1&days=90', {
      scroll: false,
    })
  })

  it('disables the longer ranges on a plan without them', async () => {
    const user = userEvent.setup()
    mount(true)
    expect(screen.getByRole('button', { name: '7 days' })).toBeEnabled()
    expect(screen.getByRole('button', { name: '30 days' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '90 days' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: '30 days' }))
    expect(replace).not.toHaveBeenCalled()
  })
})
