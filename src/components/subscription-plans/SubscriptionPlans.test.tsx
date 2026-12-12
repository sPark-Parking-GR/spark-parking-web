// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { ToastProvider } from '@/components/portal/Toast'

const refresh = vi.hoisted(() => vi.fn())
const archiveDriverPlanAction = vi.hoisted(() => vi.fn())
const archiveOperatorPlanAction = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, replace: vi.fn(), push: vi.fn() }),
  usePathname: () => '/admin/driver-plans',
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('@/lib/driver-plan-actions', () => ({
  saveDriverPlanAction: vi.fn(),
  archiveDriverPlanAction,
}))
vi.mock('@/lib/operator-plan-actions', () => ({
  saveOperatorPlanAction: vi.fn(),
  archiveOperatorPlanAction,
}))

import { DriverPlanEditor } from '@/components/DriverPlanEditor'
import { OperatorPlanEditor } from '@/components/OperatorPlanEditor'
import { ArchivePlanButton as DriverArchive } from '@/components/driver-plans/ArchivePlanButton'
import { ArchivePlanButton as OperatorArchive } from '@/components/ArchivePlanButton'
import { emptyDriverPlanDraft } from '@/lib/driver-plan-types'
import { PlanTable } from './PlanTable'
import type { PlanRow, PlanTableLabels } from './PlanTable'
import type { OperatorPlanDraft } from '@/lib/operator-plan-api'
import { ALL_ANALYTICS_SECTIONS } from '@spark/types'

function renderIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ToastProvider>{ui}</ToastProvider>
    </NextIntlClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  refresh.mockReset()
  archiveDriverPlanAction.mockReset()
  archiveOperatorPlanAction.mockReset()
})

const labels: PlanTableLabels = {
  table: 'Plans',
  name: 'Name',
  code: 'Code',
  price: 'Price',
  billing: 'Billing',
  subscribers: 'Subscribers',
  visibility: 'Visibility',
  status: 'Status',
  actions: 'Actions',
  public: 'Public',
  private: 'Private',
}

const row: PlanRow = {
  id: 'p1',
  name: 'Gold',
  code: 'gold',
  priceCents: 990,
  currency: 'EUR',
  intervalLabel: 'Monthly',
  subscribers: 4,
  isPublic: false,
  lifecycleStatus: 'ARCHIVED',
  lifecycleLabel: 'Archived',
}

describe('PlanTable', () => {
  it('links the name to the detail page and labels every column', () => {
    renderIntl(<PlanTable rows={[row]} basePath="/admin/driver-plans" labels={labels} />)

    expect(screen.getByRole('link', { name: 'Gold' })).toHaveAttribute(
      'href',
      '/admin/driver-plans/p1',
    )
    expect(screen.getAllByRole('columnheader')).toHaveLength(8)
    expect(screen.getByText('Private')).toBeInTheDocument()
    expect(screen.getByText('Archived')).toBeInTheDocument()
    expect(within(screen.getAllByRole('row')[1] as HTMLElement).queryByRole('button')).toBeNull()
  })

  it('renders row actions', () => {
    renderIntl(
      <PlanTable
        rows={[{ ...row, actions: <button type="button">Do</button> }]}
        basePath="/x"
        labels={labels}
      />,
    )
    expect(screen.getByRole('button', { name: 'Do' })).toBeInTheDocument()
  })
})

describe('ArchivePlanButton', () => {
  it('confirms with a reason and refreshes on success', async () => {
    archiveDriverPlanAction.mockResolvedValue({ ok: true })
    const user = userEvent.setup()
    renderIntl(<DriverArchive planId="p1" planName="Gold" subscribers={0} />)

    await user.click(screen.getByRole('button', { name: 'Archive' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Reason (optional)'), 'Retired')
    await user.click(screen.getByRole('button', { name: 'Archive plan' }))

    await waitFor(() => expect(archiveDriverPlanAction).toHaveBeenCalledWith('p1', 'Retired'))
    await waitFor(() => expect(refresh).toHaveBeenCalled())
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('blocks a too-short reason and closes on Escape', async () => {
    const user = userEvent.setup()
    renderIntl(<OperatorArchive planId="p2" planName="Pro" subscribers={2} iconOnly />)

    await user.click(screen.getByRole('button', { name: 'Archive plan: Pro' }))
    await user.type(screen.getByLabelText('Reason (optional)'), 'ab')

    expect(screen.getByRole('alert')).toHaveTextContent('at least 3 characters')
    expect(screen.getByRole('button', { name: 'Archive plan' })).toBeDisabled()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(archiveOperatorPlanAction).not.toHaveBeenCalled()
  })

  it('shows the refusal from the server inside the dialog', async () => {
    archiveOperatorPlanAction.mockResolvedValue({
      ok: false,
      errorKey: 'errors.conflict',
      detail: 'Two operators are still on it.',
    })
    const user = userEvent.setup()
    renderIntl(<OperatorArchive planId="p2" planName="Pro" subscribers={2} />)

    await user.click(screen.getByRole('button', { name: 'Archive plan' }))
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Archive plan' }),
    )

    expect(await screen.findByText('Two operators are still on it.')).toBeInTheDocument()
    expect(refresh).not.toHaveBeenCalled()
  })
})

describe('DriverPlanEditor', () => {
  it('starts clean, goes dirty on typing and discards', async () => {
    const user = userEvent.setup()
    renderIntl(<DriverPlanEditor mode="create" plan={emptyDriverPlanDraft('New driver plan')} />)

    expect(screen.getByText('All changes saved')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Discard' })).toBeNull()

    const name = screen.getByRole('textbox', { name: /^Name/ })
    await user.type(name, ' X')
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Discard' }))
    expect(name).toHaveValue('New driver plan')
    expect(screen.getByText('All changes saved')).toBeInTheDocument()
  })

  it('lists validation issues and keeps Create plan disabled until fixed', async () => {
    const user = userEvent.setup()
    renderIntl(<DriverPlanEditor mode="create" plan={emptyDriverPlanDraft('New driver plan')} />)

    await user.type(screen.getByRole('textbox', { name: /^Name/ }), '!')
    expect(screen.getByText('Fix before saving')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create plan' })).toBeDisabled()

    await user.type(screen.getByRole('textbox', { name: /^Code/ }), 'gold')
    expect(screen.queryByText('Fix before saving')).toBeNull()
    expect(screen.getByRole('button', { name: 'Create plan' })).toBeEnabled()
  })

  it('makes the code read-only when editing and toggles the discount off', async () => {
    const user = userEvent.setup()
    renderIntl(
      <DriverPlanEditor
        mode="edit"
        planId="p1"
        plan={{ ...emptyDriverPlanDraft('Gold'), code: 'gold' }}
      />,
    )

    expect(screen.getByRole('textbox', { name: /^Code/ })).toHaveAttribute('readonly')
    const discount = screen.getByRole('spinbutton', { name: /^Booking discount/ })
    expect(discount).toBeDisabled()
    await user.click(screen.getByRole('checkbox', { name: 'No discount: Booking discount (%)' }))
    expect(discount).toBeEnabled()
    expect(screen.getByRole('switch', { name: /Booking fee waived/ })).toBeInTheDocument()
  })
})

const operatorDraft: OperatorPlanDraft = {
  code: 'pro',
  name: 'Pro',
  description: '',
  priceCents: 4990,
  currency: 'EUR',
  interval: 'MONTHLY',
  entitlements: {
    maxFacilities: 3,
    maxTariffPlans: null,
    maxStaffSeats: 5,
    features: [],
    commissionBps: 250,
    analytics: ALL_ANALYTICS_SECTIONS,
  },
  isPublic: true,
  sortOrder: 0,
  trialDays: null,
}

describe('OperatorPlanEditor', () => {
  it('restores the previous limit when Unlimited is switched back off, and discards', async () => {
    const user = userEvent.setup()
    renderIntl(<OperatorPlanEditor mode="edit" planId="p2" plan={operatorDraft} />)

    const facilities = screen.getByRole('spinbutton', { name: /^Facilities/ })
    expect(facilities).toHaveValue(3)
    await user.click(screen.getByRole('checkbox', { name: 'Unlimited: Facilities' }))
    expect(facilities).toBeDisabled()
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument()

    await user.click(screen.getByRole('checkbox', { name: 'Unlimited: Facilities' }))
    expect(facilities).toHaveValue(3)
    expect(screen.getByText('All changes saved')).toBeInTheDocument()

    await user.type(screen.getByRole('textbox', { name: /^Plan name/ }), 'x')
    await user.click(screen.getByRole('button', { name: 'Discard' }))
    expect(screen.getByRole('textbox', { name: /^Plan name/ })).toHaveValue('Pro')
  })

  it('toggles features and public visibility', async () => {
    const user = userEvent.setup()
    renderIntl(<OperatorPlanEditor mode="edit" planId="p2" plan={operatorDraft} />)

    const group = screen.getByRole('group', { name: /Features/ })
    const advanced = screen.getByRole('checkbox', { name: 'Advanced analytics' })
    expect(group).toContainElement(advanced)
    await user.click(advanced)
    expect(advanced).toBeChecked()
    await user.click(screen.getByRole('switch', { name: /Public plan/ }))
    expect(screen.getByRole('switch', { name: /Public plan/ })).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
  })

  it('lists only the sections valid for each audience and edits them per audience', async () => {
    const user = userEvent.setup()
    renderIntl(<OperatorPlanEditor mode="edit" planId="p2" plan={operatorDraft} />)

    const owners = screen.getByRole('group', { name: 'Owners' })
    const staff = screen.getByRole('group', { name: 'Staff' })
    expect(within(owners).getByRole('checkbox', { name: 'Team performance' })).toBeChecked()
    expect(within(staff).queryByRole('checkbox', { name: 'Team performance' })).toBeNull()
    expect(within(staff).getByRole('checkbox', { name: 'My activity' })).toBeChecked()

    await user.click(within(staff).getByRole('checkbox', { name: 'Ratings' }))
    expect(within(staff).getByRole('checkbox', { name: 'Ratings' })).not.toBeChecked()
    expect(within(owners).getByRole('checkbox', { name: 'Ratings' })).toBeChecked()
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
  })
})
