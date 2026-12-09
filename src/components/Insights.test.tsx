// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '../../messages/en.json'
import { ToastProvider } from '@/components/portal/Toast'

const push = vi.hoisted(() => vi.fn())
const refresh = vi.hoisted(() => vi.fn())
const setBillingEnabledAction = vi.hoisted(() => vi.fn())
const startOperatorCheckoutAction = vi.hoisted(() => vi.fn())
const requestUpgradeAction = vi.hoisted(() => vi.fn())
const ingestionActions = vi.hoisted(() => ({
  retryFailedTilesAction: vi.fn(),
  runPromotionAction: vi.fn(),
  runReclassifyAction: vi.fn(),
  setIngestionBacklogAction: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh }),
}))
vi.mock('@/lib/system-flags-actions', () => ({ setBillingEnabledAction }))
vi.mock('@/lib/operator-subscription-actions', () => ({
  startOperatorCheckoutAction,
  requestUpgradeAction,
}))
vi.mock('@/lib/ingestion-actions', () => ingestionActions)
vi.mock('@/components/DashboardLoading', () => ({
  useDashboardLoading: () => ({ setLoading: vi.fn() }),
}))

import { BillingFlagToggle } from './BillingFlagToggle'
import { BillingPlanCatalog } from './BillingPlanCatalog'
import { BillingPlanPanel } from './BillingPlanPanel'
import { DateRangeControl } from './DateRangeControl'
import { IngestionPanel } from './IngestionPanel'
import { ALL_ANALYTICS_SECTIONS } from '@spark/types'
import { TopFacilitiesTable } from './TopFacilitiesTable'
import type { OperatorPlanSummary, MyOperatorSubscription } from '@/lib/operator-subscription-api'
import type { IngestionStatus } from '@/lib/ingestion-types'

function renderIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ToastProvider>{ui}</ToastProvider>
    </NextIntlClientProvider>,
  )
}

beforeEach(() => {
  setBillingEnabledAction.mockReset()
  startOperatorCheckoutAction.mockReset()
  requestUpgradeAction.mockReset()
  Object.values(ingestionActions).forEach((fn) => fn.mockReset())
})

afterEach(() => {
  cleanup()
  push.mockReset()
  refresh.mockReset()
})

const HREFS = {
  '7d': '/admin/analytics?range=7d',
  '30d': '/admin/analytics',
  '90d': '/admin/analytics?range=90d',
  '12m': '/admin/analytics?range=12m',
}

describe('DateRangeControl', () => {
  it('marks the active preset and navigates to another', async () => {
    const user = userEvent.setup()
    renderIntl(<DateRangeControl active="30d" hrefs={HREFS} />)

    const group = screen.getByRole('group', { name: 'Date range' })
    expect(within(group).getByRole('button', { name: '30 days' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await user.click(within(group).getByRole('button', { name: '90 days' }))
    expect(push).toHaveBeenCalledWith('/admin/analytics?range=90d')
  })
})

describe('TopFacilitiesTable', () => {
  it('renders column headers and a row per facility', () => {
    renderIntl(
      <TopFacilitiesTable
        currency="EUR"
        items={[
          {
            facilityId: 'f1',
            facilityName: 'Central Park',
            operatorId: 'o1',
            grossRevenueCents: 12000,
            refundedCents: 0,
            netRevenueCents: 12000,
            bookingCount: 7,
          },
        ]}
      />,
    )
    expect(screen.getByRole('columnheader', { name: 'Facility' })).toHaveAttribute('scope', 'col')
    expect(screen.getByRole('cell', { name: 'Central Park' })).toBeInTheDocument()
    expect(screen.getByText('7')).toBeInTheDocument()
  })
})

const SUBSCRIPTION: MyOperatorSubscription = {
  planCode: 'pro',
  planName: 'Pro',
  status: 'ACTIVE',
  currentPeriodStart: '2026-11-01T00:00:00.000Z',
  currentPeriodEnd: '2026-12-01T00:00:00.000Z',
  trialEndsAt: null,
  cancelAtPeriodEnd: false,
  source: 'subscription',
  entitlements: {
    maxFacilities: 5,
    maxTariffPlans: 10,
    maxStaffSeats: null,
    commissionBps: 500,
    analytics: ALL_ANALYTICS_SECTIONS,
    features: ['analytics.advanced'],
  },
  usage: { facilities: 5, tariffPlans: 1, staffSeats: 2 },
}

describe('BillingPlanPanel', () => {
  it('shows the plan, status and a limit warning when a quota is full', () => {
    renderIntl(<BillingPlanPanel subscription={SUBSCRIPTION} />)

    expect(screen.getByRole('complementary', { name: 'Your plan' })).toHaveTextContent('Pro')
    expect(screen.getByText('Active')).toBeInTheDocument()
    expect(screen.getByText(/reached your plan limit for: Facilities/)).toBeInTheDocument()
    expect(screen.getByText('At limit')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Resource' })).toHaveAttribute('scope', 'col')
  })

  it('keeps the active-trial display', () => {
    renderIntl(
      <BillingPlanPanel
        subscription={{
          ...SUBSCRIPTION,
          status: 'TRIALING',
          trialEndsAt: '2026-12-20T00:00:00.000Z',
          usage: { facilities: 1, tariffPlans: 0, staffSeats: 0 },
          entitlements: { ...SUBSCRIPTION.entitlements, maxFacilities: 1 },
        }}
      />,
    )
    expect(screen.getByText(/Your trial ends on/)).toBeInTheDocument()
    expect(screen.getByText('At limit')).toBeInTheDocument()
  })

  it('drops the zeroed limits once the trial is over and prompts for a plan', () => {
    renderIntl(
      <BillingPlanPanel
        subscription={{
          ...SUBSCRIPTION,
          planName: null,
          status: null,
          source: 'trial_expired',
          trialEndsAt: '2026-12-01T00:00:00.000Z',
          entitlements: {
            maxFacilities: 0,
            maxTariffPlans: 0,
            maxStaffSeats: 0,
            commissionBps: 0,
            analytics: ALL_ANALYTICS_SECTIONS,
            features: [],
          },
          usage: { facilities: 1, tariffPlans: 1, staffSeats: 1 },
        }}
      />,
    )
    expect(screen.getByText(/Your trial ended on/)).toBeInTheDocument()
    expect(screen.queryByText(/Your trial ends on/)).toBeNull()
    expect(
      screen.getByText(/Choose a plan below to keep adding and changing things/),
    ).toBeInTheDocument()
    expect(screen.queryByText('At limit')).toBeNull()
    expect(screen.queryByText(/reached your plan limit/)).toBeNull()
    expect(screen.queryByText(/ \/ 0/)).toBeNull()
    expect(screen.getAllByText('1')).toHaveLength(3)
  })

  it('falls back to the free plan labels', () => {
    renderIntl(
      <BillingPlanPanel
        subscription={{
          ...SUBSCRIPTION,
          planName: null,
          status: null,
          currentPeriodStart: null,
          currentPeriodEnd: null,
          usage: { facilities: 0, tariffPlans: 0, staffSeats: 0 },
        }}
      />,
    )
    expect(screen.getByText('No plan')).toBeInTheDocument()
    expect(screen.getByText('Free plan')).toBeInTheDocument()
    expect(screen.queryByText('At limit')).toBeNull()
  })
})

const PLANS: OperatorPlanSummary[] = [
  {
    id: 'p1',
    code: 'pro',
    name: 'Pro',
    description: null,
    priceCents: 2900,
    currency: 'EUR',
    interval: 'MONTHLY',
    entitlements: SUBSCRIPTION.entitlements,
  },
  {
    id: 'p2',
    code: 'max',
    name: 'Max',
    description: 'Everything',
    priceCents: 9900,
    currency: 'EUR',
    interval: 'YEARLY',
    entitlements: SUBSCRIPTION.entitlements,
  },
]

describe('BillingPlanCatalog', () => {
  it('highlights the current plan and offers upgrades only on the others', () => {
    renderIntl(<BillingPlanCatalog plans={PLANS} currentPlanCode="pro" />)

    expect(screen.getByText('Your current plan')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Upgrade now' })).toHaveLength(1)
  })

  it('shows the checkout error under the plan', async () => {
    startOperatorCheckoutAction.mockResolvedValue({ ok: false, errorKey: 'errors.genericError' })
    const user = userEvent.setup()
    renderIntl(<BillingPlanCatalog plans={PLANS} currentPlanCode="pro" />)

    await user.click(screen.getByRole('button', { name: 'Upgrade now' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong')
    expect(startOperatorCheckoutAction).toHaveBeenCalledWith('p2')
  })

  it('opens the request dialog, sends it and closes with Escape', async () => {
    requestUpgradeAction.mockResolvedValue({ ok: true })
    const user = userEvent.setup()
    renderIntl(<BillingPlanCatalog plans={PLANS} currentPlanCode="pro" />)

    await user.click(screen.getByRole('button', { name: 'Have questions? Message us instead' }))
    const dialog = screen.getByRole('dialog', { name: 'Request Max' })
    await user.type(within(dialog).getByLabelText('Message (optional)'), 'Two seats please')
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }))

    await waitFor(() => expect(requestUpgradeAction).toHaveBeenCalledWith('p2', 'Two seats please'))
    expect(await within(dialog).findByRole('status')).toHaveTextContent('Request sent')

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('BillingFlagToggle', () => {
  it('flips at once, before the server answers, and rolls back when it refuses', async () => {
    let answer: (result: { ok: false; errorKey: string }) => void = () => {}
    setBillingEnabledAction.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const user = userEvent.setup()
    renderIntl(<BillingFlagToggle initialEnabled={false} />)

    const toggle = screen.getByRole('switch')
    await user.click(toggle)
    expect(toggle).toBeChecked()

    await act(async () => answer({ ok: false, errorKey: 'errors.forbidden' }))
    await waitFor(() => expect(toggle).not.toBeChecked())
    expect(screen.getByRole('status')).toHaveTextContent('do not have permission')
  })

  it('toggles the flag and shows the new state', async () => {
    setBillingEnabledAction.mockResolvedValue({ ok: true })
    const user = userEvent.setup()
    renderIntl(<BillingFlagToggle initialEnabled />)

    const toggle = screen.getByRole('switch', { name: 'Bookings, payments and subscriptions' })
    expect(toggle).toBeChecked()
    await user.click(toggle)

    await waitFor(() => expect(toggle).not.toBeChecked())
    expect(setBillingEnabledAction).toHaveBeenCalledWith(false)
    expect(refresh).toHaveBeenCalled()
  })

  it('rolls the switch back and announces the error when the update fails', async () => {
    setBillingEnabledAction.mockResolvedValue({ ok: false, errorKey: 'errors.forbidden' })
    const user = userEvent.setup()
    renderIntl(<BillingFlagToggle initialEnabled={false} />)

    const toggle = screen.getByRole('switch')
    await user.click(toggle)

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('do not have permission'),
    )
    expect(toggle).not.toBeChecked()
  })
})

const STATUS: IngestionStatus = {
  tiles: { FAILED: 2, FETCHED: 4 },
  rawPlaces: { PENDING: 3, SKIPPED: 1 },
  coverage: { planned: 100, seeded: 40 },
  facilities: { published: 10, unpublished: 2 },
  naming: { street: 5, none: 1 },
  recentFailures: [{ south: 1, west: 2, north: 3, east: 4, error: 'timeout' }],
  control: {
    backlogEnabled: true,
    redis: 'ok',
    workers: { fetch: 1, promote: 1, backlog: 1 },
    queues: {
      fetch: { waiting: 1, active: 2, delayed: 0, failed: 0 },
      promote: { waiting: 0, active: 0, delayed: 0, failed: 3 },
    },
    lastTick: null,
    nextTickAt: null,
  },
}

describe('IngestionPanel', () => {
  it('reports the crawl state, coverage and failures', () => {
    renderIntl(<IngestionPanel status={STATUS} />)

    expect(screen.getByRole('heading', { name: 'Running' })).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Coverage' })).toHaveAttribute(
      'aria-valuenow',
      '40',
    )
    expect(screen.getByRole('cell', { name: '1, 2 → 3, 4' })).toBeInTheDocument()
    expect(screen.getByText('timeout')).toBeInTheDocument()
  })

  it('shows the empty failures state and unavailable queues', () => {
    renderIntl(
      <IngestionPanel
        status={{
          ...STATUS,
          recentFailures: [],
          tiles: {},
          control: { ...STATUS.control, queues: null },
        }}
      />,
    )
    expect(screen.getByText('No failed areas.')).toBeInTheDocument()
    expect(screen.getByText(/Queue figures are unavailable/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Run: Retry failed areas' })).toBeDisabled()
  })

  it('runs an action and refreshes, or surfaces the error', async () => {
    ingestionActions.runPromotionAction.mockResolvedValueOnce({ ok: true })
    ingestionActions.runReclassifyAction.mockResolvedValueOnce({
      ok: false,
      errorKey: 'errors.rateLimited',
    })
    const user = userEvent.setup()
    renderIntl(<IngestionPanel status={STATUS} />)

    await user.click(screen.getByRole('button', { name: 'Run: Import and name now' }))
    await waitFor(() => expect(refresh).toHaveBeenCalled())

    const reclassify = screen.getByRole('button', { name: 'Run: Re-check classification' })
    await waitFor(() => expect(reclassify).toBeEnabled())
    await user.click(reclassify)
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many requests')
  })

  it('flips the crawl switch through the action', async () => {
    ingestionActions.setIngestionBacklogAction.mockResolvedValue({ ok: true })
    const user = userEvent.setup()
    renderIntl(<IngestionPanel status={STATUS} />)

    await user.click(screen.getByRole('switch', { name: 'Automatic crawl' }))
    expect(ingestionActions.setIngestionBacklogAction).toHaveBeenCalledWith(false)
  })
})
