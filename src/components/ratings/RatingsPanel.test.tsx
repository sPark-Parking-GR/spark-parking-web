// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider, createTranslator } from 'next-intl'
import type { OperatorRatingsOverview, PublicReview } from '@spark/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../messages/en.json'

const api = vi.hoisted(() => ({
  getOperatorRatingsOverview: vi.fn(),
  listOperatorReviews: vi.fn(),
}))

vi.mock('next-intl/server', () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: 'en', messages, namespace: namespace as 'ratings' }),
  getLocale: async () => 'en',
}))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/dashboard/ratings',
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string
    children: React.ReactNode
    className?: string
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}))
vi.mock('@/lib/dal', () => ({
  buildQuery: (base: string, params: Record<string, string | undefined>) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter((e): e is [string, string] => e[1] !== undefined),
    ).toString()
    return qs ? `${base}?${qs}` : base
  },
}))
vi.mock('@/lib/ratings-api', () => api)
vi.mock('@/lib/ratings-actions', () => ({
  replyToReviewAction: vi.fn(),
  deleteReplyAction: vi.fn(),
}))
vi.mock('@/components/ratings/RatingTrendChart', () => ({
  RatingTrendChart: () => <div>trend chart</div>,
}))

import { PlanGateProvider } from '@/components/PlanGate'
import { ToastProvider } from '@/components/portal/Toast'
import { RatingsPanel } from './RatingsPanel'

const review = (over: Partial<PublicReview> = {}): PublicReview => ({
  id: 'r1',
  rating: 5,
  body: 'Easy parking',
  amenityRatings: [{ amenity: 'cctv', rating: 4 }],
  authorName: 'Maria K.',
  verifiedVisit: true,
  createdAt: '2026-11-20T10:00:00.000Z',
  updatedAt: '2026-11-20T10:00:00.000Z',
  ownerReply: null,
  mine: false,
  ...over,
})

const LOCKED: OperatorRatingsOverview = {
  facilityId: 'f1',
  locked: true,
  summary: { average: 4.4, count: 12, distribution: null, amenities: null },
  recent: [review()],
  insights: null,
}

const UNLOCKED: OperatorRatingsOverview = {
  facilityId: 'f1',
  locked: false,
  summary: {
    average: 4.4,
    count: 12,
    distribution: { 1: 0, 2: 1, 3: 1, 4: 3, 5: 7 },
    amenities: [{ amenity: 'cctv', average: 4.2, count: 5 }],
  },
  recent: [review()],
  insights: {
    monthly: [{ month: '2026-11', average: 4.4, count: 3 }],
    benchmark: { areaAverage: 4.1, areaCount: 6, radiusMeters: 3000 },
  },
}

async function renderPanel(canReply: boolean, filters = {}) {
  const panel = await RatingsPanel({
    facilityId: 'f1',
    basePath: '/dashboard/ratings',
    filters,
    canReply,
  })
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <PlanGateProvider billingEnabled>
        <ToastProvider>{panel}</ToastProvider>
      </PlanGateProvider>
    </NextIntlClientProvider>,
  )
}

beforeEach(() => {
  api.getOperatorRatingsOverview.mockReset()
  api.listOperatorReviews.mockReset()
})

afterEach(cleanup)

describe('RatingsPanel', () => {
  it('locks the insight sections and shows only the latest reviews on a plan without them', async () => {
    api.getOperatorRatingsOverview.mockResolvedValue(LOCKED)
    await renderPanel(true)

    expect(screen.getByRole('heading', { name: 'Rating breakdown and trends' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Every review, with replies' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Latest reviews' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Star distribution' })).toBeNull()
    expect(screen.getAllByRole('link', { name: 'Upgrade your plan' })).toHaveLength(2)
    expect(screen.getByText('Easy parking')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reply' })).toBeNull()
    expect(api.listOperatorReviews).not.toHaveBeenCalled()
  })

  it('shows distribution, amenities, trend and benchmark when the plan has insights', async () => {
    api.getOperatorRatingsOverview.mockResolvedValue(UNLOCKED)
    api.listOperatorReviews.mockResolvedValue({ items: [review()], nextCursor: 'next1' })
    await renderPanel(true)

    expect(screen.getByRole('heading', { name: 'Star distribution' })).toBeInTheDocument()
    const amenities = screen.getByRole('heading', { name: 'By amenity' }).closest('section')
    expect(within(amenities as HTMLElement).getByText('CCTV')).toBeInTheDocument()
    expect(screen.getByText('trend chart')).toBeInTheDocument()
    expect(
      screen.getByText('Your 4.4 is above the 4.1 average of 6 car parks within 3 km.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Upgrade your plan' })).toBeNull()
    expect(screen.getByRole('link', { name: /Older reviews/ })).toHaveAttribute(
      'href',
      '/dashboard/ratings?cursor=next1',
    )
  })

  it('gives owners reply controls', async () => {
    api.getOperatorRatingsOverview.mockResolvedValue(UNLOCKED)
    api.listOperatorReviews.mockResolvedValue({ items: [review()], nextCursor: null })
    await renderPanel(true)
    expect(screen.getByRole('button', { name: 'Reply' })).toBeInTheDocument()
  })

  it('keeps staff read-only', async () => {
    api.getOperatorRatingsOverview.mockResolvedValue(UNLOCKED)
    api.listOperatorReviews.mockResolvedValue({
      items: [
        review({
          ownerReply: { body: 'Thanks!', repliedAt: '2026-11-21T10:00:00.000Z', stale: false },
        }),
      ],
      nextCursor: null,
    })
    await renderPanel(false)
    expect(screen.getByText('Thanks!')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /reply/i })).toBeNull()
  })

  it('flags a reply to an earlier version and nudges the owner to update it', async () => {
    api.getOperatorRatingsOverview.mockResolvedValue(UNLOCKED)
    api.listOperatorReviews.mockResolvedValue({
      items: [
        review({
          ownerReply: { body: 'Thanks!', repliedAt: '2026-11-21T10:00:00.000Z', stale: true },
        }),
      ],
      nextCursor: null,
    })
    await renderPanel(true)
    expect(screen.getByText('Replied to an earlier version')).toBeInTheDocument()
    expect(screen.getByText(/edited this review after your reply/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit reply' })).toBeInTheDocument()
  })

  it('shows no stale marker on a current reply', async () => {
    api.getOperatorRatingsOverview.mockResolvedValue(UNLOCKED)
    api.listOperatorReviews.mockResolvedValue({
      items: [
        review({
          ownerReply: { body: 'Thanks!', repliedAt: '2026-11-21T10:00:00.000Z', stale: false },
        }),
      ],
      nextCursor: null,
    })
    await renderPanel(true)
    expect(screen.queryByText('Replied to an earlier version')).toBeNull()
  })

  it('passes the filters to the API and says when nothing matches', async () => {
    api.getOperatorRatingsOverview.mockResolvedValue(UNLOCKED)
    api.listOperatorReviews.mockResolvedValue({ items: [], nextCursor: null })
    await renderPanel(true, { rating: 2, withComment: true })
    expect(api.listOperatorReviews).toHaveBeenCalledWith({
      facilityId: 'f1',
      rating: 2,
      withComment: true,
    })
    expect(screen.getByText('No reviews match')).toBeInTheDocument()
  })
})
