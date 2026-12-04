// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { NextIntlClientProvider, createTranslator } from 'next-intl'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '../../messages/en.json'

const quota = vi.hoisted(() => ({ gate: vi.fn() }))

vi.mock('next-intl/server', () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: 'en', messages: en, namespace: namespace as 'tariffs' }),
}))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/dashboard/tariffs',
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
vi.mock('@/lib/plan-headroom', () => ({ loadQuotaGate: quota.gate }))
vi.mock('@/lib/dal', () => ({
  requireSession: async () => ({ user: { role: 'operator_admin', id: 'u1' } }),
  loadPage: async (fn: () => Promise<unknown>) => fn(),
  buildQuery: (base: string) => base,
}))
vi.mock('@/lib/tariff-api', () => ({ listTariffPlans: async () => ({ items: [] }) }))
vi.mock('@/components/TariffEditor', () => ({ TariffEditor: () => <div>tariff editor</div> }))
vi.mock('@/components/TrialExpiredGate', () => ({
  TrialExpiredGate: () => <div>plan picker</div>,
}))
vi.mock('@/components/TariffPlanTable', () => ({ TariffPlanTable: () => null }))
vi.mock('@/components/SearchInput', () => ({ SearchInput: () => null }))
vi.mock('@/components/Pagination', () => ({ Pagination: () => null }))
vi.mock('@/components/tariff-sort', () => ({ sortTariffPlans: (items: unknown[]) => items }))

import { PlanGateProvider } from '@/components/PlanGate'
import TariffsPage from './(dashboard)/dashboard/tariffs/page'
import NewTariffPlanPage from './(dashboard)/dashboard/tariffs/new/page'

function renderWithIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <PlanGateProvider billingEnabled>{ui}</PlanGateProvider>
    </NextIntlClientProvider>,
  )
}

afterEach(cleanup)
beforeEach(() => quota.gate.mockReset())

describe('tariffs list pre-check', () => {
  const props = { searchParams: Promise.resolve({}) }

  it('keeps the create button usable with headroom', async () => {
    quota.gate.mockResolvedValue({ state: 'open' })
    renderWithIntl(await TariffsPage(props))
    expect(screen.getAllByRole('link', { name: /New/i }).length).toBeGreaterThan(0)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('disables create and shows the limit banner at the limit', async () => {
    quota.gate.mockResolvedValue({ state: 'limit', limit: 1, used: 1 })
    renderWithIntl(await TariffsPage(props))
    expect(screen.getByRole('alert')).toHaveTextContent('used every tariff plan')
    expect(screen.getByRole('link', { name: 'Upgrade your plan' })).toHaveAttribute(
      'href',
      '/dashboard/billing',
    )
    const create = screen.getAllByRole('button').find((b) => b.hasAttribute('disabled'))
    expect(create).toBeDefined()
  })

  it('also disables create when the trial is over, without the limit banner', async () => {
    quota.gate.mockResolvedValue({ state: 'trial_expired' })
    renderWithIntl(await TariffsPage(props))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getAllByRole('button').some((b) => b.hasAttribute('disabled'))).toBe(true)
  })
})

describe('new tariff entry point', () => {
  it('shows the editor with headroom', async () => {
    quota.gate.mockResolvedValue({ state: 'open' })
    renderWithIntl(await NewTariffPlanPage())
    expect(screen.getByText('tariff editor')).toBeInTheDocument()
  })

  it('sends a full operator back to the list with the limit flag', async () => {
    quota.gate.mockResolvedValue({ state: 'limit', limit: 1, used: 1 })
    await expect(NewTariffPlanPage()).rejects.toThrow('redirect:/dashboard/tariffs?tariffLimit=1')
  })

  it('replaces the editor with the plan picker once the trial is over', async () => {
    quota.gate.mockResolvedValue({ state: 'trial_expired' })
    renderWithIntl(await NewTariffPlanPage())
    expect(screen.getByText('plan picker')).toBeInTheDocument()
    expect(screen.queryByText('tariff editor')).toBeNull()
  })
})
