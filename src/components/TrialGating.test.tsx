// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { NextIntlClientProvider, createTranslator } from 'next-intl'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '../../messages/en.json'
import el from '../../messages/el.json'

const listCatalog = vi.hoisted(() => vi.fn())
const planUsage = vi.hoisted(() => vi.fn())

vi.mock('next-intl/server', () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: 'en', messages: en, namespace: namespace as 'trial' }),
}))
vi.mock('@/lib/operator-subscription-api', () => ({ listOperatorPlanCatalog: listCatalog }))
vi.mock('@/lib/plan-usage-api', () => ({ loadPlanUsage: planUsage }))
vi.mock('./BillingPlanCatalog', () => ({
  BillingPlanCatalog: ({ plans }: { plans: { name: string }[] }) => (
    <ul aria-label="catalog">
      {plans.map((plan) => (
        <li key={plan.name}>{plan.name}</li>
      ))}
    </ul>
  ),
}))
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

import { PlanGateProvider } from './PlanGate'
import { TrialBanner } from './TrialBanner'
import { TrialExpiredGate, isTrialExpired } from './TrialExpiredGate'

function renderWithIntl(ui: ReactElement, messages: typeof en | typeof el = en, locale = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  )
}

afterEach(cleanup)

describe('TrialBanner', () => {
  it('renders nothing when there is no trial to report', () => {
    const { container } = renderWithIntl(<TrialBanner state={{ kind: 'none' }} canManagePlan />)
    expect(container).toBeEmptyDOMElement()
  })

  it('counts the days left with a plain tone', () => {
    renderWithIntl(
      <TrialBanner state={{ kind: 'active', daysLeft: 10, warn: false }} canManagePlan />,
    )
    expect(screen.getByText('10 days left in your free trial.')).toBeInTheDocument()
    expect(document.querySelector('.pt-t-warn')).toBeNull()
  })

  it('uses the singular and the warning tone on the last days', () => {
    renderWithIntl(
      <TrialBanner state={{ kind: 'active', daysLeft: 1, warn: true }} canManagePlan />,
    )
    expect(screen.getByText('1 day left in your free trial.')).toBeInTheDocument()
    expect(document.querySelector('.pt-t-warn')).not.toBeNull()
  })

  it('speaks Greek', () => {
    renderWithIntl(
      <TrialBanner state={{ kind: 'active', daysLeft: 2, warn: true }} canManagePlan />,
      el,
      'el',
    )
    expect(screen.getByText(/Απομένουν 2 ημέρες/)).toBeInTheDocument()
  })

  it('shows an alert with a plan link for the owner once expired', () => {
    renderWithIntl(
      <PlanGateProvider billingEnabled>
        <TrialBanner state={{ kind: 'expired' }} canManagePlan />
      </PlanGateProvider>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Your free trial has ended')
    expect(screen.getByRole('link', { name: 'Choose a plan' })).toHaveAttribute(
      'href',
      '/dashboard/billing',
    )
  })

  it('points staff at the owner instead of offering a plan link', () => {
    renderWithIntl(<TrialBanner state={{ kind: 'expired' }} canManagePlan={false} />)
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByRole('alert')).toHaveTextContent('Ask the account owner')
  })

  it('never links to the billing page while billing is off', () => {
    renderWithIntl(
      <PlanGateProvider billingEnabled={false}>
        <TrialBanner state={{ kind: 'active', daysLeft: 2, warn: true }} canManagePlan />
      </PlanGateProvider>,
    )
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByText('Contact sPark to change your plan.')).toBeInTheDocument()
  })
})

describe('TrialExpiredGate', () => {
  beforeEach(() => {
    listCatalog.mockReset().mockResolvedValue([{ id: 'p1', name: 'Pro' }])
  })

  it('shows the plan picker to the owner', async () => {
    renderWithIntl(await TrialExpiredGate({ role: 'operator_admin' }))
    expect(screen.getByText('Choose a plan to continue')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'catalog' })).toHaveTextContent('Pro')
  })

  it('shows staff a message and never loads the catalog', async () => {
    renderWithIntl(await TrialExpiredGate({ role: 'operator_staff' }))
    expect(listCatalog).not.toHaveBeenCalled()
    expect(screen.queryByRole('list', { name: 'catalog' })).toBeNull()
    expect(screen.getAllByText(/Ask the account owner/).length).toBeGreaterThan(0)
  })

  it('falls back to a message when the catalog is unavailable', async () => {
    listCatalog.mockRejectedValue(new Error('down'))
    renderWithIntl(await TrialExpiredGate({ role: 'operator_admin' }))
    expect(screen.getByText(/No plans are available/)).toBeInTheDocument()
  })

  it('isTrialExpired follows the enforced source only', async () => {
    planUsage.mockResolvedValue({ source: 'trial_expired' })
    expect(await isTrialExpired()).toBe(true)
    planUsage.mockResolvedValue({ source: 'subscription' })
    expect(await isTrialExpired()).toBe(false)
    planUsage.mockResolvedValue(null)
    expect(await isTrialExpired()).toBe(false)
  })
})
