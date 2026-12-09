// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type {
  EngagementCounts,
  InsightsPortfolio,
  MyActivity,
  OperatorAuditItem,
  TeamActivityCounts,
  TeamPerformance,
} from '@spark/types'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../messages/en.json'

const replace = vi.fn()
const loadMore = vi.hoisted(() => vi.fn())
let search = ''

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/dashboard/team/activity',
  useSearchParams: () => new URLSearchParams(search),
}))
vi.mock('@/lib/operator-analytics-actions', () => ({ loadMoreAuditAction: loadMore }))

import { PlanGateProvider } from '@/components/PlanGate'
import { PortfolioLocked, PortfolioView } from '@/components/insights/PortfolioView'
import { AuditFeed } from './AuditFeed'
import { AuditFeedFilters } from './AuditFeedFilters'
import { MyActivityView } from './MyActivityView'
import { TeamPerformanceView } from './TeamPerformanceView'

function renderUi(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <PlanGateProvider billingEnabled>{ui}</PlanGateProvider>
    </NextIntlClientProvider>,
  )
}

const engagement = (over: Partial<EngagementCounts> = {}): EngagementCounts => ({
  impressions: 0,
  detailViews: 0,
  routeRequests: 0,
  saves: 0,
  bookings: 0,
  ...over,
})

const activity = (over: Partial<TeamActivityCounts> = {}): TeamActivityCounts => ({
  checkIns: 0,
  checkOuts: 0,
  cancellations: 0,
  refunds: 0,
  reviewReplies: 0,
  facilityEdits: 0,
  tariffEdits: 0,
  ...over,
})

const RANGE = { from: '2026-11-09T00:00:00.000Z', to: '2026-12-10T00:00:00.000Z' }

const PORTFOLIO: InsightsPortfolio = {
  operatorId: 'op1',
  days: 30,
  generatedAt: '2026-12-09T10:00:00.000Z',
  totals: engagement({ impressions: 1200, detailViews: 300, routeRequests: 90, bookings: 30 }),
  previous: engagement({ impressions: 1000, detailViews: 300, routeRequests: 100, bookings: 0 }),
  series: [
    { day: '2026-12-08', ...engagement({ impressions: 500, detailViews: 100 }) },
    { day: '2026-12-09', ...engagement({ impressions: 700, detailViews: 200 }) },
  ],
  facilities: [
    {
      facilityId: 'f1',
      facilityName: 'Harbour Deck',
      ...engagement({ impressions: 300 }),
      ratingAverage: 4.5,
      ratingCount: 12,
    },
    {
      facilityId: 'f2',
      facilityName: 'Old Town Lot',
      ...engagement({ impressions: 900 }),
      ratingAverage: null,
      ratingCount: 0,
    },
  ],
}

const SERIES = [
  { day: '2026-12-08', ...activity({ checkIns: 5, checkOuts: 4 }) },
  { day: '2026-12-09', ...activity({ checkIns: 3, refunds: 1 }) },
]

const TEAM: TeamPerformance = {
  operatorId: 'op1',
  range: RANGE,
  totals: activity({ checkIns: 8, checkOuts: 4, refunds: 1 }),
  series: SERIES,
  members: [
    {
      userId: 'u1',
      name: 'Eleni Papadaki',
      memberRole: 'STAFF',
      counts: activity({ checkIns: 2 }),
      total: 2,
      lastActiveAt: '2026-12-09T08:30:00.000Z',
    },
    {
      userId: 'u2',
      name: null,
      memberRole: 'ADMIN',
      counts: activity({ checkIns: 6, checkOuts: 4, refunds: 1 }),
      total: 11,
      lastActiveAt: null,
    },
  ],
}

const item = (n: number, over: Partial<OperatorAuditItem> = {}): OperatorAuditItem => ({
  id: `a${n}`,
  action: 'booking.cancelled',
  entityType: 'Booking',
  entityId: `booking-${n}-abcdefghij`,
  entityLabel: `Booking ${n}`,
  facilityId: 'f1',
  actorId: 'u1',
  actorName: `Member ${n}`,
  createdAt: '2026-12-09T08:00:00.000Z',
  ...over,
})

beforeEach(() => {
  search = ''
})

afterEach(() => {
  cleanup()
  replace.mockReset()
  loadMore.mockReset()
})

describe('PortfolioView', () => {
  it('shows totals against the period before', () => {
    renderUi(<PortfolioView portfolio={PORTFOLIO} />)
    const tiles = screen.getByRole('region', { name: 'Totals across all your car parks' })
    const seen = within(tiles).getByText('Seen in search').closest('article') as HTMLElement
    expect(within(seen).getByText('1,200')).toBeInTheDocument()
    expect(within(seen).getByText('+20%')).toBeInTheDocument()
    expect(within(seen).getByText('vs 1,000 before')).toBeInTheDocument()
    const routes = within(tiles).getByText('Directions requested').closest('article') as HTMLElement
    expect(within(routes).getByText('−10%')).toBeInTheDocument()
  })

  it('ranks car parks by how often they were seen, with their rating', () => {
    renderUi(<PortfolioView portfolio={PORTFOLIO} />)
    const table = screen.getByRole('table', { name: '' })
    const rows = within(table).getAllByRole('row').slice(1)
    expect(within(rows[0]!).getByText('Old Town Lot')).toBeInTheDocument()
    expect(within(rows[0]!).getByText('No ratings')).toBeInTheDocument()
    expect(within(rows[1]!).getByText('Harbour Deck')).toBeInTheDocument()
    expect(within(rows[1]!).getByText('4.5')).toBeInTheDocument()
    expect(within(rows[1]!).getByText('12 reviews')).toBeInTheDocument()
  })

  it('draws the daily series and can show it as a table', async () => {
    const user = userEvent.setup()
    renderUi(<PortfolioView portfolio={PORTFOLIO} />)
    expect(screen.getByRole('heading', { name: 'Daily engagement' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Table' }))
    expect(screen.getByText('9 Dec 2026')).toBeInTheDocument()
  })

  it('pitches the upgrade where a plan without advanced insights would see it', () => {
    renderUi(<PortfolioLocked />)
    expect(screen.getByRole('heading', { name: 'Portfolio insights' })).toBeInTheDocument()
    expect(screen.getByText(/Available on plans with advanced insights/)).toBeInTheDocument()
  })
})

describe('TeamPerformanceView', () => {
  it('shows one tile per kind of action', () => {
    renderUi(<TeamPerformanceView performance={TEAM} />)
    const tiles = screen.getByRole('region', { name: 'Totals for the period' })
    for (const label of [
      'Check-ins',
      'Check-outs',
      'Cancellations',
      'Refunds',
      'Review replies',
      'Car park edits',
      'Tariff edits',
    ]) {
      expect(within(tiles).getByText(label)).toBeInTheDocument()
    }
    const checkIns = within(tiles).getByText('Check-ins').closest('article') as HTMLElement
    expect(within(checkIns).getByText('8')).toBeInTheDocument()
  })

  it('lists members by total with their role and last activity', () => {
    renderUi(<TeamPerformanceView performance={TEAM} />)
    const table = screen.getByRole('table', { name: '' })
    const rows = within(table).getAllByRole('row').slice(1)
    expect(within(rows[0]!).getByText('Unnamed member')).toBeInTheDocument()
    expect(within(rows[0]!).getByText('Admin')).toBeInTheDocument()
    expect(within(rows[0]!).getByText('11')).toBeInTheDocument()
    expect(within(rows[0]!).getByText('No activity yet')).toBeInTheDocument()
    expect(within(rows[1]!).getByText('Eleni Papadaki')).toBeInTheDocument()
    expect(within(rows[1]!).getByText('Staff')).toBeInTheDocument()
  })

  it('says so when there are no members', () => {
    renderUi(<TeamPerformanceView performance={{ ...TEAM, members: [] }} />)
    expect(screen.getByText('No team members yet')).toBeInTheDocument()
  })
})

describe('MyActivityView', () => {
  const mine: MyActivity = {
    operatorId: 'op1',
    range: RANGE,
    counts: activity({ checkIns: 7, reviewReplies: 2 }),
    total: 9,
    series: SERIES,
    lastActiveAt: '2026-12-09T08:30:00.000Z',
  }

  it('shows the caller their own counts and total', () => {
    renderUi(<MyActivityView activity={mine} />)
    expect(screen.getByText(/Your actions/)).toBeInTheDocument()
    const checkIns = screen.getByText('Check-ins').closest('article') as HTMLElement
    expect(within(checkIns).getByText('7')).toBeInTheDocument()
    expect(screen.queryByText('Team members')).toBeNull()
  })

  it('says so when there has been no activity', () => {
    renderUi(<MyActivityView activity={{ ...mine, lastActiveAt: null, total: 0 }} />)
    expect(screen.getByText(/No activity yet/)).toBeInTheDocument()
  })
})

describe('AuditFeed', () => {
  const base = {
    scope: 'team' as const,
    operatorId: 'op1',
    filters: { action: 'booking.cancelled', from: '2026-12-01' },
    filtered: false,
  }

  it('labels each entry with the actor and the audit action', () => {
    renderUi(
      <AuditFeed
        {...base}
        initial={{ items: [item(1), item(2, { actorName: null })], nextCursor: null }}
      />,
    )
    expect(screen.getByText(/Member 1/)).toBeInTheDocument()
    expect(screen.getAllByText(/cancelled a booking/).length).toBe(2)
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull()
  })

  it('loads the next page by cursor and appends it, then stops when the cursor runs out', async () => {
    const user = userEvent.setup()
    loadMore.mockResolvedValueOnce({ ok: true, page: { items: [item(3)], nextCursor: null } })
    renderUi(<AuditFeed {...base} initial={{ items: [item(1), item(2)], nextCursor: 'cur-1' }} />)

    await user.click(screen.getByRole('button', { name: 'Load more' }))

    await waitFor(() => expect(screen.getByText(/Member 3/)).toBeInTheDocument())
    expect(loadMore).toHaveBeenCalledWith({
      scope: 'team',
      operatorId: 'op1',
      filters: base.filters,
      cursor: 'cur-1',
    })
    expect(screen.getByText(/Member 1/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull()
  })

  it('keeps what is shown and offers a retry when a page fails', async () => {
    const user = userEvent.setup()
    loadMore.mockResolvedValueOnce({ ok: false, reason: 'failed' })
    renderUi(<AuditFeed {...base} initial={{ items: [item(1)], nextCursor: 'cur-1' }} />)

    await user.click(screen.getByRole('button', { name: 'Load more' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load more entries")
    expect(screen.getByText(/Member 1/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Load more' })).toBeEnabled()
  })

  it('says the plan does not include the section when the page is refused', async () => {
    const user = userEvent.setup()
    loadMore.mockResolvedValueOnce({ ok: false, reason: 'forbidden' })
    renderUi(<AuditFeed {...base} initial={{ items: [item(1)], nextCursor: 'cur-1' }} />)
    await user.click(screen.getByRole('button', { name: 'Load more' }))
    expect(await screen.findByRole('alert')).toHaveTextContent("doesn't include this section")
  })

  it('tells an empty feed from an empty filtered feed', () => {
    const { rerender } = renderUi(<AuditFeed {...base} initial={{ items: [], nextCursor: null }} />)
    expect(screen.getByText('Actions appear here as they happen.')).toBeInTheDocument()
    rerender(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AuditFeed {...base} filtered initial={{ items: [], nextCursor: null }} />
      </NextIntlClientProvider>,
    )
    expect(screen.getByText('No entries match these filters.')).toBeInTheDocument()
  })
})

describe('AuditFeedFilters', () => {
  const members = [{ id: 'u1', label: 'eleni@example.com' }]
  const facilities = [{ id: 'f1', name: 'Harbour Deck' }]

  it('puts a chosen member, action, car park and dates in the URL', async () => {
    const user = userEvent.setup()
    renderUi(<AuditFeedFilters members={members} facilities={facilities} />)

    await user.selectOptions(screen.getByLabelText('Filter by member'), 'u1')
    expect(replace).toHaveBeenLastCalledWith('/dashboard/team/activity?actorId=u1', {
      scroll: false,
    })
    await user.selectOptions(screen.getByLabelText('Filter by action'), 'booking.cancelled')
    expect(replace).toHaveBeenLastCalledWith('/dashboard/team/activity?action=booking.cancelled', {
      scroll: false,
    })
    await user.selectOptions(screen.getByLabelText('Filter by car park'), 'f1')
    expect(replace).toHaveBeenLastCalledWith('/dashboard/team/activity?facilityId=f1', {
      scroll: false,
    })
  })

  it('keeps the other filters and drops one that is cleared', async () => {
    const user = userEvent.setup()
    search = 'action=booking.cancelled&facilityId=f1'
    renderUi(<AuditFeedFilters members={members} facilities={facilities} />)
    await user.selectOptions(screen.getByLabelText('Filter by car park'), '')
    expect(replace).toHaveBeenLastCalledWith('/dashboard/team/activity?action=booking.cancelled', {
      scroll: false,
    })
  })

  it('has no member filter on a personal feed', () => {
    renderUi(<AuditFeedFilters facilities={facilities} />)
    expect(screen.queryByLabelText('Filter by member')).toBeNull()
    expect(screen.getByLabelText('Filter by action')).toBeInTheDocument()
  })
})
