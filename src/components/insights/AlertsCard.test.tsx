// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { OperatorAlert, OperatorAlertKind } from '@spark/types'
import { OPERATOR_ALERT_KINDS } from '@spark/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import elMessages from '../../../messages/el.json'
import messages from '../../../messages/en.json'

const actions = vi.hoisted(() => ({
  markAlertReadAction: vi.fn(),
  markAllAlertsReadAction: vi.fn(),
}))

vi.mock('@/lib/insights-actions', () => actions)
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

import { PlanGateProvider } from '@/components/PlanGate'
import { ToastProvider } from '@/components/portal/Toast'
import { AlertsCard } from './AlertsCard'
import { BellLink } from './BellLink'
import { UnreadAlerts } from './UnreadAlerts'

const NOW = '2026-12-04T12:00:00.000Z'

const PAYLOADS: Record<OperatorAlertKind, OperatorAlert['payload']> = {
  LOW_REVIEW: { facilityName: 'Agora', rating: 2 },
  RATING_DROP: { facilityName: 'Agora', from: 4.6, to: 4.1 },
  VIEWS_DROP: { facilityName: 'Agora', percent: 34 },
  VIEWS_UP: { facilityName: 'Agora', percent: 41 },
  MILESTONE: { facilityName: 'Agora', count: 1000, metric: 'detailViews' },
  TRIAL_ENDING: { daysLeft: 3 },
  TRIAL_EXPIRED: {},
  QUOTA_REACHED: { resource: 'facilities', limit: 2 },
  PENDING_VERIFICATION: { facilityName: 'Agora' },
  FACILITY_UNPUBLISHED: { facilityName: 'Agora' },
  NO_TARIFF: { facilityName: 'Agora' },
  REVIEW_EDITED_AFTER_REPLY: { reviewId: 'r1', rating: 4 },
}

const EXPECTED: Record<OperatorAlertKind, string> = {
  LOW_REVIEW: 'Agora received a 2-star review.',
  RATING_DROP: 'The rating of Agora dropped from 4.6 to 4.1.',
  VIEWS_DROP: 'Page views for Agora are down 34% on last week.',
  VIEWS_UP: 'Page views for Agora are up 41% on last week.',
  MILESTONE: 'Agora reached 1,000 page views.',
  TRIAL_ENDING: 'Your free trial ends in 3 days.',
  TRIAL_EXPIRED: 'Your free trial has ended. Choose a plan to keep your car parks bookable.',
  QUOTA_REACHED: 'You have reached the limit of your plan for car parks: 2.',
  PENDING_VERIFICATION:
    'Agora is waiting for sPark to verify your business. It is not visible to riders yet.',
  FACILITY_UNPUBLISHED: 'Agora is not published, so riders cannot see it.',
  NO_TARIFF: 'Agora has no tariff, so riders cannot book it.',
  REVIEW_EDITED_AFTER_REPLY:
    'A rider edited the 4-star review you replied to. Check whether your reply still fits.',
}

const alert = (kind: OperatorAlertKind, over: Partial<OperatorAlert> = {}): OperatorAlert => ({
  id: `a-${kind}`,
  kind,
  severity: 'info',
  facilityId: 'f1',
  payload: PAYLOADS[kind],
  createdAt: '2026-12-04T11:00:00.000Z',
  readAt: null,
  ...over,
})

function renderWith(ui: React.ReactNode, { locale = 'en', billing = true } = {}) {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'el' ? elMessages : messages}>
      <PlanGateProvider billingEnabled={billing}>
        <ToastProvider>{ui}</ToastProvider>
      </PlanGateProvider>
    </NextIntlClientProvider>,
  )
}

beforeEach(() => {
  actions.markAlertReadAction.mockReset().mockResolvedValue({ ok: true })
  actions.markAllAlertsReadAction.mockReset().mockResolvedValue({ ok: true })
})
afterEach(cleanup)

describe('alert messages', () => {
  it('marks a reminder with its number out of three', () => {
    renderWith(
      <AlertsCard
        alerts={[
          alert('PENDING_VERIFICATION', { payload: { facilityName: 'Agora', reminder: 2 } }),
        ]}
        unreadCount={1}
        now={NOW}
      />,
    )
    expect(screen.getByText('Reminder 2 of 3')).toBeInTheDocument()
  })

  it('shows no reminder marker on an ordinary alert', () => {
    renderWith(<AlertsCard alerts={[alert('NO_TARIFF')]} unreadCount={1} now={NOW} />)
    expect(screen.queryByText(/^Reminder/)).toBeNull()
  })

  it.each(OPERATOR_ALERT_KINDS)('renders %s from its payload', (kind) => {
    renderWith(<AlertsCard alerts={[alert(kind)]} unreadCount={1} now={NOW} />)
    expect(screen.getByText(EXPECTED[kind])).toBeInTheDocument()
    expect(screen.getByText('1 hour ago')).toBeInTheDocument()
  })

  it.each([
    ['en', { count: 1, metric: 'reviews' }, 'Agora received its first review'],
    ['en', { count: 10, metric: 'reviews' }, 'Agora reached 10 reviews'],
    ['en', { count: 1000, metric: 'impressions' }, 'Agora reached 1,000 searches'],
    ['el', { count: 1, metric: 'reviews' }, 'Το Agora έλαβε την πρώτη του αξιολόγηση'],
    ['el', { count: 10, metric: 'reviews' }, 'Το Agora έφτασε τις 10 αξιολογήσεις'],
  ])('words the %s milestone %j', (locale, payload, expected) => {
    renderWith(
      <AlertsCard
        alerts={[alert('MILESTONE', { payload: { facilityName: 'Agora', ...payload } })]}
        unreadCount={1}
        now={NOW}
      />,
      { locale },
    )
    expect(screen.getByText(expected + '.')).toBeInTheDocument()
  })

  it.each([
    ['facilities', 'car parks'],
    ['tariffPlans', 'tariff plans'],
    ['staffSeats', 'team members'],
  ])('labels the %s quota', (resource, label) => {
    renderWith(
      <AlertsCard
        alerts={[alert('QUOTA_REACHED', { payload: { resource, limit: 2 } })]}
        unreadCount={1}
        now={NOW}
      />,
    )
    expect(
      screen.getByText(`You have reached the limit of your plan for ${label}: 2.`),
    ).toBeInTheDocument()
  })

  it.each(OPERATOR_ALERT_KINDS)(
    'renders %s in Greek without a raw key or a missing value',
    (kind) => {
      const { container } = renderWith(
        <AlertsCard alerts={[alert(kind)]} unreadCount={1} now={NOW} />,
        { locale: 'el' },
      )
      const text = container.querySelector('.pt-list__title')?.textContent ?? ''
      expect(text.length).toBeGreaterThan(10)
      expect(text).not.toMatch(/businessInsights|\{|\}/)
    },
  )

  it.each(OPERATOR_ALERT_KINDS)('degrades %s with an empty payload instead of failing', (kind) => {
    const { container } = renderWith(
      <AlertsCard alerts={[alert(kind, { payload: {} })]} unreadCount={1} now={NOW} />,
    )
    const text = container.querySelector('.pt-list__title')?.textContent ?? ''
    expect(text.length).toBeGreaterThan(10)
    expect(text).not.toMatch(/businessInsights|\{|\}/)
  })

  it('offers billing links only while billing is reachable', () => {
    const { unmount } = renderWith(
      <AlertsCard alerts={[alert('TRIAL_ENDING')]} unreadCount={1} now={NOW} />,
    )
    expect(screen.getByRole('link', { name: 'Choose a plan' })).toHaveAttribute(
      'href',
      '/dashboard/billing',
    )
    unmount()
    renderWith(<AlertsCard alerts={[alert('TRIAL_ENDING')]} unreadCount={1} now={NOW} />, {
      billing: false,
    })
    expect(screen.queryByRole('link', { name: 'Choose a plan' })).toBeNull()
  })
})

describe('AlertsCard', () => {
  it('says so when there is nothing', () => {
    renderWith(<AlertsCard alerts={[]} unreadCount={0} now={NOW} />)
    expect(screen.getByText('No alerts')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mark all read' })).toBeNull()
  })

  it('marks one alert read and counts down', async () => {
    const user = userEvent.setup()
    renderWith(
      <AlertsCard alerts={[alert('LOW_REVIEW'), alert('NO_TARIFF')]} unreadCount={2} now={NOW} />,
    )
    expect(screen.getByText('2 unread alerts')).toBeInTheDocument()

    const item = screen.getByText(EXPECTED.LOW_REVIEW).closest('li') as HTMLElement
    await user.click(within(item).getByRole('button', { name: 'Mark as read' }))

    expect(actions.markAlertReadAction).toHaveBeenCalledWith('a-LOW_REVIEW')
    expect(await screen.findByText('1 unread alert')).toBeInTheDocument()
    expect(within(item).queryByRole('button', { name: 'Mark as read' })).toBeNull()
  })

  it('marks everything read', async () => {
    const user = userEvent.setup()
    renderWith(
      <AlertsCard alerts={[alert('LOW_REVIEW'), alert('NO_TARIFF')]} unreadCount={2} now={NOW} />,
    )
    await user.click(screen.getByRole('button', { name: 'Mark all read' }))
    expect(actions.markAllAlertsReadAction).toHaveBeenCalledTimes(1)
    expect(await screen.findByText('Nothing new')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mark all read' })).toBeNull()
  })

  it('puts the alert back and says why when the API refuses', async () => {
    actions.markAlertReadAction.mockResolvedValue({ ok: false, errorKey: 'errors.forbidden' })
    const user = userEvent.setup()
    renderWith(<AlertsCard alerts={[alert('LOW_REVIEW')]} unreadCount={1} now={NOW} />)
    await user.click(screen.getByRole('button', { name: 'Mark as read' }))
    expect(await screen.findByText('You do not have permission to do that.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mark as read' })).toBeInTheDocument()
  })
})

describe('UnreadAlerts', () => {
  it('links to the full list when more are unread than shown', () => {
    renderWith(<UnreadAlerts alerts={[alert('LOW_REVIEW')]} unreadCount={5} now={NOW} />)
    expect(screen.getByRole('link', { name: 'See all 5 unread alerts' })).toHaveAttribute(
      'href',
      '/dashboard/insights#alerts',
    )
  })
})

describe('BellLink', () => {
  it('links to the alerts panel and carries the unread count', () => {
    renderWith(<BellLink unreadCount={4} />)
    const link = screen.getByRole('link', { name: 'Alerts, 4 unread' })
    expect(link).toHaveAttribute('href', '/dashboard/insights#alerts')
    expect(link).toHaveTextContent('4')
  })

  it('shows no badge when everything is read, and caps a long count', () => {
    const { unmount } = renderWith(<BellLink unreadCount={0} />)
    const link = screen.getByRole('link', { name: 'Alerts' })
    expect(link.querySelector('.ds-ibtn__badge')).toBeNull()
    unmount()
    renderWith(<BellLink unreadCount={25} />)
    expect(screen.getByRole('link')).toHaveTextContent('9+')
  })
})
