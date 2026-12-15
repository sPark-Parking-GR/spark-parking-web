// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider, createTranslator } from 'next-intl'
import type { AdminReview } from '@spark/types'
import { afterEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../messages/en.json'

const api = vi.hoisted(() => ({ listAdminReviews: vi.fn() }))

vi.mock('next-intl/server', () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: 'en', messages, namespace: namespace as 'ratings' }),
}))
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))
vi.mock('@/lib/dal', () => ({
  buildQuery: (base: string, params: Record<string, string>) =>
    `${base}?${new URLSearchParams(params)}`,
}))
vi.mock('@/lib/ratings-api', () => api)
vi.mock('@/lib/ratings-actions', () => ({ setReviewStatusAction: vi.fn() }))

import { ToastProvider } from '@/components/portal/Toast'
import { AdminReviewsPanel } from './AdminReviewsPanel'

const review = (id: string, status: AdminReview['status'], body: string): AdminReview => ({
  id,
  facilityId: 'f1',
  facilityName: 'Central Lot',
  status,
  rating: 3,
  body,
  amenityRatings: [],
  authorName: 'Maria K.',
  verifiedVisit: false,
  createdAt: '2026-11-20T10:00:00.000Z',
  updatedAt: '2026-11-20T10:00:00.000Z',
  moderationReason: status === 'HIDDEN' ? 'Spam' : null,
  authorSuspended: false,
  ownerReply: null,
  mine: false,
})

async function renderPanel(cursor?: string) {
  const ui = await AdminReviewsPanel({ facilityId: 'f1', basePath: '/admin/facilities/f1', cursor })
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ToastProvider>{ui}</ToastProvider>
    </NextIntlClientProvider>,
  )
}

afterEach(cleanup)

describe('AdminReviewsPanel', () => {
  it('asks for every status, so a hidden review is still listed after a reload', async () => {
    api.listAdminReviews.mockResolvedValue({
      items: [review('r1', 'PUBLISHED', 'Fine'), review('r2', 'HIDDEN', 'Rude text')],
      nextCursor: null,
    })
    await renderPanel('c1')
    expect(api.listAdminReviews).toHaveBeenCalledWith({
      facilityId: 'f1',
      status: 'ALL',
      cursor: 'c1',
    })

    const hidden = screen.getByText('Rude text').closest('li') as HTMLElement
    expect(within(hidden).getByText('Hidden')).toBeInTheDocument()
    expect(within(hidden).getByRole('button', { name: 'Restore' })).toBeInTheDocument()

    const published = screen.getByText('Fine').closest('li') as HTMLElement
    expect(within(published).queryByText('Hidden')).toBeNull()
    expect(within(published).getByRole('button', { name: 'Hide' })).toBeInTheDocument()
  })

  it('shows the reason of a hidden review and flags a suspended author', async () => {
    api.listAdminReviews.mockResolvedValue({
      items: [{ ...review('r2', 'HIDDEN', 'Rude text'), authorSuspended: true }],
      nextCursor: null,
    })
    await renderPanel()
    const item = screen.getByText('Rude text').closest('li') as HTMLElement
    expect(within(item).getByText('Reason shown to the author: Spam')).toBeInTheDocument()
    expect(within(item).getByText('Author suspended')).toBeInTheDocument()
  })

  it('shows no suspension badge for an active author', async () => {
    api.listAdminReviews.mockResolvedValue({
      items: [review('r1', 'PUBLISHED', 'Fine')],
      nextCursor: null,
    })
    await renderPanel()
    expect(screen.queryByText('Author suspended')).toBeNull()
  })

  it('pages with the cursor the API returned', async () => {
    api.listAdminReviews.mockResolvedValue({
      items: [review('r1', 'HIDDEN', 'x')],
      nextCursor: 'next',
    })
    await renderPanel()
    expect(screen.getByRole('link', { name: /Older/ })).toHaveAttribute(
      'href',
      '/admin/facilities/f1?tab=reviews&cursor=next',
    )
  })

  it('says when there are no reviews at all', async () => {
    api.listAdminReviews.mockResolvedValue({ items: [], nextCursor: null })
    await renderPanel()
    expect(screen.getByText('Nothing published for this car park.')).toBeInTheDocument()
  })
})
