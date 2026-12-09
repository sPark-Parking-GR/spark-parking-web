// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '../../messages/en.json'
import type { OperatorPlanView, OperatorSubscriptionView } from '@/lib/operator-plan-api'
import type { DriverSubscriptionDetail } from '@/lib/driver-plan-types'
import { ALL_ANALYTICS_SECTIONS } from '@spark/types'

const refresh = vi.hoisted(() => vi.fn())
const getImpactPreviewAction = vi.hoisted(() => vi.fn())
const archiveResourceAction = vi.hoisted(() => vi.fn())
const restoreResourceAction = vi.hoisted(() => vi.fn())
const tombstoneResourceAction = vi.hoisted(() => vi.fn())
const purgeResourceAction = vi.hoisted(() => vi.fn())
const suspendUserAction = vi.hoisted(() => vi.fn())
const assignUserRoleAction = vi.hoisted(() => vi.fn())
const requestUserDemotionAction = vi.hoisted(() => vi.fn())
const approveUserDemotionAction = vi.hoisted(() => vi.fn())
const rejectUserDemotionAction = vi.hoisted(() => vi.fn())
const restoreUserAction = vi.hoisted(() => vi.fn())
const suspendMobileUserAction = vi.hoisted(() => vi.fn())
const eraseMobileUserAction = vi.hoisted(() => vi.fn())
const reactivateMobileUserAction = vi.hoisted(() => vi.fn())
const revokeMobileUserSessionsAction = vi.hoisted(() => vi.fn())
const assignOperatorPlanAction = vi.hoisted(() => vi.fn())
const setOperatorOverrideAction = vi.hoisted(() => vi.fn())
const assignDriverSubscriptionAction = vi.hoisted(() => vi.fn())
const setDriverEntitlementOverrideAction = vi.hoisted(() => vi.fn())
const changeOperatorMemberRoleAction = vi.hoisted(() => vi.fn())
const removeOperatorMemberAction = vi.hoisted(() => vi.fn())
const suspendOperatorAction = vi.hoisted(() => vi.fn())
const reactivateOperatorAction = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, replace: vi.fn(), push: vi.fn() }),
  usePathname: () => '/admin/users/u1',
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('@/lib/lifecycle-actions', () => ({
  getImpactPreviewAction,
  archiveResourceAction,
  restoreResourceAction,
  tombstoneResourceAction,
  purgeResourceAction,
}))
vi.mock('@/lib/identity-actions', () => ({
  suspendUserAction,
  restoreUserAction,
  assignUserRoleAction,
  requestUserDemotionAction,
  approveUserDemotionAction,
  rejectUserDemotionAction,
}))
vi.mock('@/lib/mobile-user-actions', () => ({
  suspendMobileUserAction,
  eraseMobileUserAction,
  reactivateMobileUserAction,
  revokeMobileUserSessionsAction,
}))
vi.mock('@/lib/operator-plan-actions', () => ({
  assignOperatorPlanAction,
  setOperatorOverrideAction,
}))
vi.mock('@/lib/driver-plan-actions', () => ({
  assignDriverSubscriptionAction,
  setDriverEntitlementOverrideAction,
}))
vi.mock('@/lib/operator-member-actions', () => ({
  changeOperatorMemberRoleAction,
  removeOperatorMemberAction,
}))
vi.mock('@/lib/operator-actions', () => ({
  suspendOperatorAction,
  reactivateOperatorAction,
}))

import { ApproveUserDemotionButton } from './ApproveUserDemotionButton'
import { AssignUserRoleButton } from './AssignUserRoleButton'
import { DemoteUserButton } from './DemoteUserButton'
import { DriverSubscriptionPanel } from './DriverSubscriptionPanel'
import { ImpactPreviewPanel } from './ImpactPreviewPanel'
import { LifecycleActionButton } from './LifecycleActionButton'
import { MobileUserActions } from './MobileUserActions'
import { OperatorMembersTable } from './OperatorMembersTable'
import { OperatorSubscriptionPanel } from './OperatorSubscriptionPanel'
import { ReactivateOperatorButton } from './ReactivateOperatorButton'
import { RejectUserDemotionButton } from './RejectUserDemotionButton'
import { RestoreUserButton } from './RestoreUserButton'
import { SuspendOperatorButton } from './SuspendOperatorButton'
import { SuspendUserButton } from './SuspendUserButton'
import { DetailSkeleton } from './portal/DetailSkeleton'
import { TextareaField } from './portal/TextareaField'

function renderIntl(ui: ReactElement) {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
})

const dialog = () => screen.getByRole('dialog')

describe('LifecycleActionButton', () => {
  const emptyPreview = { blockers: [], warnings: [], effects: [], requiresForce: false }

  function renderButton(action: 'archive' | 'restore' | 'tombstone' | 'purge') {
    return renderIntl(
      <LifecycleActionButton
        resourceType="operator"
        resourceId="op-1"
        resourceLabel="Central Park"
        action={action}
      />,
    )
  }

  it('keeps archive disabled until the impact preview loaded and a reason is typed, then confirms', async () => {
    getImpactPreviewAction.mockResolvedValue({ ok: true, data: emptyPreview })
    archiveResourceAction.mockResolvedValue({ ok: true })
    const user = renderButton('archive')

    await user.click(screen.getByRole('button', { name: 'Archive' }))
    const confirm = within(dialog()).getByRole('button', { name: 'Archive' })
    expect(within(dialog()).getByRole('heading', { name: 'Archive Central Park' })).toBeVisible()
    expect(getImpactPreviewAction).toHaveBeenCalledWith('operator', 'op-1', 'archive')
    expect(await screen.findByText('No related records will be affected.')).toBeVisible()
    expect(confirm).toBeDisabled()

    await user.type(screen.getByLabelText(/Reason/), 'Closed down')
    expect(confirm).toBeEnabled()
    await user.click(confirm)

    await waitFor(() =>
      expect(archiveResourceAction).toHaveBeenCalledWith('operator', 'op-1', 'Closed down'),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(refresh).toHaveBeenCalled()
  })

  it('stays disabled while the preview reports blockers', async () => {
    getImpactPreviewAction.mockResolvedValue({
      ok: true,
      data: {
        ...emptyPreview,
        blockers: [{ code: 'bookings', message: 'Open bookings', remedy: 'Cancel them first' }],
      },
    })
    const user = renderButton('tombstone')

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await user.type(await screen.findByLabelText(/Reason/), 'Duplicate')

    expect(await screen.findByText('This action is blocked')).toBeVisible()
    expect(within(dialog()).getByRole('button', { name: 'Delete' })).toBeDisabled()
  })

  it('restores without an impact preview and without a required reason', async () => {
    restoreResourceAction.mockResolvedValue({ ok: true })
    const user = renderButton('restore')

    await user.click(screen.getByRole('button', { name: 'Restore' }))
    expect(getImpactPreviewAction).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Reason (optional)')).toBeVisible()

    await user.click(within(dialog()).getByRole('button', { name: 'Restore' }))
    await waitFor(() =>
      expect(restoreResourceAction).toHaveBeenCalledWith('operator', 'op-1', undefined),
    )
  })

  it('announces a refusal in the dialog and keeps it open', async () => {
    getImpactPreviewAction.mockResolvedValue({ ok: true, data: emptyPreview })
    archiveResourceAction.mockResolvedValue({ ok: false, errorKey: 'errors.conflict' })
    const user = renderButton('archive')

    await user.click(screen.getByRole('button', { name: 'Archive' }))
    await user.type(await screen.findByLabelText(/Reason/), 'Because')
    await user.click(within(dialog()).getByRole('button', { name: 'Archive' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This action can no longer be applied',
    )
    expect(dialog()).toBeVisible()
  })

  it('shows the pending-approval note after a purge request', async () => {
    getImpactPreviewAction.mockResolvedValue({ ok: true, data: emptyPreview })
    purgeResourceAction.mockResolvedValue({ ok: true })
    const user = renderButton('purge')

    await user.click(screen.getByRole('button', { name: 'Purge permanently' }))
    await user.type(await screen.findByLabelText(/Reason/), 'GDPR request')
    await user.click(within(dialog()).getByRole('button', { name: 'Purge permanently' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Submitted for review')
    expect(within(dialog()).getAllByRole('button', { name: 'Close' })).toHaveLength(2)
  })

  it('closes on Escape and renders an icon-only trigger with a name', async () => {
    getImpactPreviewAction.mockResolvedValue({ ok: true, data: emptyPreview })
    const user = renderIntl(
      <LifecycleActionButton
        resourceType="user"
        resourceId="u1"
        resourceLabel="Anna"
        action="tombstone"
        icon={<svg data-testid="icon" />}
        iconOnly
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(dialog()).toBeVisible()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('ImpactPreviewPanel', () => {
  const base = { acknowledged: false, onAcknowledgeChange: vi.fn() }

  it('announces loading and a failed load', () => {
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <ImpactPreviewPanel {...base} loading error={false} preview={null} />
      </NextIntlClientProvider>,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Checking impact…')

    rerender(
      <NextIntlClientProvider locale="en" messages={messages}>
        <ImpactPreviewPanel {...base} loading={false} error preview={null} />
      </NextIntlClientProvider>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load the impact preview')
  })

  it('lists blockers, warnings with an acknowledge box, and effects', async () => {
    const onAcknowledgeChange = vi.fn()
    const user = renderIntl(
      <ImpactPreviewPanel
        loading={false}
        error={false}
        acknowledged={false}
        onAcknowledgeChange={onAcknowledgeChange}
        preview={{
          requiresForce: true,
          blockers: [{ code: 'b', message: 'Open bookings', remedy: 'Cancel them' }],
          warnings: [{ code: 'w', message: 'Facilities archived', count: 3 }],
          effects: [{ entity: 'facility', action: 'archive', count: 2 }],
        }}
      />,
    )

    expect(screen.getByText('Open bookings — Cancel them')).toBeVisible()
    expect(screen.getByText('Facilities archived (3)')).toBeVisible()
    expect(screen.getByText('2 × facility — archive')).toBeVisible()
    await user.click(
      screen.getByRole('checkbox', {
        name: 'I understand the warnings above and want to continue.',
      }),
    )
    expect(onAcknowledgeChange).toHaveBeenCalledWith(true)
  })
})

describe('TextareaField', () => {
  it('shows its error only after the person has typed or left the field', async () => {
    const user = renderIntl(
      <TextareaField
        id="r"
        label="Reason"
        required
        value=""
        onChange={vi.fn()}
        invalid
        invalidMessage="A reason is required."
      />,
    )

    const field = screen.getByLabelText(/Reason/)
    expect(screen.queryByText('A reason is required.')).not.toBeInTheDocument()
    await user.click(field)
    await user.tab()
    expect(screen.getByRole('alert')).toHaveTextContent('A reason is required.')
    expect(field).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('user lifecycle dialogs', () => {
  it('suspends only once the reason has three characters and surfaces a refusal', async () => {
    suspendUserAction.mockResolvedValue({ ok: false, errorKey: 'errors.forbidden' })
    const user = renderIntl(<SuspendUserButton id="u1" />)

    await user.click(screen.getByRole('button', { name: 'Suspend' }))
    const confirm = within(dialog()).getByRole('button', { name: 'Suspend' })
    expect(confirm).toBeDisabled()

    await user.type(screen.getByLabelText(/Reason/), 'ab')
    expect(confirm).toBeDisabled()
    await user.type(screen.getByLabelText(/Reason/), 'c')
    expect(confirm).toBeEnabled()
    await user.click(confirm)

    await waitFor(() => expect(suspendUserAction).toHaveBeenCalledWith('u1', 'abc'))
    expect(await screen.findByRole('alert')).toBeVisible()
  })

  it('restores with an optional reason', async () => {
    restoreUserAction.mockResolvedValue({ ok: true })
    const user = renderIntl(<RestoreUserButton id="u1" />)

    await user.click(screen.getByRole('button', { name: 'Restore' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Restore' }))

    await waitFor(() => expect(restoreUserAction).toHaveBeenCalledWith('u1', undefined))
  })

  it('changes a role only when it differs from the current one', async () => {
    assignUserRoleAction.mockResolvedValue({ ok: true })
    const user = renderIntl(<AssignUserRoleButton id="u1" email="a@b.gr" currentRole="USER" />)

    await user.click(screen.getByRole('button', { name: 'Change role' }))
    const confirm = within(dialog()).getByRole('button', { name: 'Save role' })
    await user.type(screen.getByLabelText(/Reason/), 'Promoted')
    expect(confirm).toBeDisabled()

    await user.selectOptions(screen.getByLabelText('New role'), 'PLATFORM_ADMIN')
    expect(confirm).toBeEnabled()
    await user.click(confirm)

    await waitFor(() =>
      expect(assignUserRoleAction).toHaveBeenCalledWith('u1', 'PLATFORM_ADMIN', 'Promoted'),
    )
  })

  it('requests a demotion with a reason', async () => {
    requestUserDemotionAction.mockResolvedValue({ ok: true })
    const user = renderIntl(<DemoteUserButton id="u1" email="a@b.gr" />)

    await user.click(screen.getByRole('button', { name: 'Demote' }))
    await user.type(screen.getByLabelText(/Reason/), 'Left the company')
    await user.click(within(dialog()).getByRole('button', { name: 'Request demotion' }))

    await waitFor(() =>
      expect(requestUserDemotionAction).toHaveBeenCalledWith('u1', 'Left the company'),
    )
  })

  it('approves and rejects a pending demotion', async () => {
    approveUserDemotionAction.mockResolvedValue({ ok: true })
    rejectUserDemotionAction.mockResolvedValue({ ok: true })
    const user = renderIntl(
      <>
        <ApproveUserDemotionButton approvalId="ap1" userId="u1" email="a@b.gr" />
        <RejectUserDemotionButton approvalId="ap1" userId="u1" email="a@b.gr" />
      </>,
    )

    await user.click(screen.getByRole('button', { name: 'Approve demotion' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Approve demotion' }))
    await waitFor(() => expect(approveUserDemotionAction).toHaveBeenCalledWith('ap1', 'u1'))

    await user.click(await screen.findByRole('button', { name: 'Reject' }))
    await user.type(screen.getByLabelText(/Reason for rejection/), 'Not agreed')
    await user.click(within(dialog()).getByRole('button', { name: 'Reject request' }))
    await waitFor(() =>
      expect(rejectUserDemotionAction).toHaveBeenCalledWith('ap1', 'u1', 'Not agreed'),
    )
  })
})

describe('operator lifecycle dialogs', () => {
  it('suspends through a confirmation and can be cancelled', async () => {
    const user = renderIntl(<SuspendOperatorButton id="op-1" />)

    await user.click(screen.getByRole('button', { name: 'Suspend' }))
    expect(within(dialog()).getByRole('button', { name: 'Suspend operator' })).toBeVisible()
    await user.click(within(dialog()).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(suspendOperatorAction).not.toHaveBeenCalled()
  })

  it('offers reactivation through a confirmation', async () => {
    const user = renderIntl(<ReactivateOperatorButton id="op-1" size="md" />)

    await user.click(screen.getByRole('button', { name: 'Reactivate' }))
    expect(dialog()).toBeVisible()
  })
})

describe('MobileUserActions', () => {
  it('renders nothing for an erased account', () => {
    renderIntl(<MobileUserActions id="m1" email="x@y.gr" status="DELETED" />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('offers reactivate, not suspend, for a suspended account', () => {
    renderIntl(<MobileUserActions id="m1" email="x@y.gr" status="SUSPENDED" />)
    expect(screen.getByRole('button', { name: 'Reactivate' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Suspend' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Erase account' })).toBeVisible()
  })

  it('erases only after the reason and the typed address both match', async () => {
    eraseMobileUserAction.mockResolvedValue({ ok: true })
    const user = renderIntl(<MobileUserActions id="m1" email="x@y.gr" status="ACTIVE" />)

    await user.click(screen.getByRole('button', { name: 'Erase account' }))
    const confirm = within(dialog()).getByRole('button', { name: 'Erase permanently' })
    expect(screen.getByText(/This cannot be undone/)).toBeVisible()

    await user.type(screen.getByLabelText(/Reason/), 'User request')
    expect(confirm).toBeDisabled()
    await user.type(screen.getByLabelText('Type x@y.gr to confirm'), 'X@Y.GR')
    expect(confirm).toBeEnabled()
    await user.click(confirm)

    await waitFor(() =>
      expect(eraseMobileUserAction).toHaveBeenCalledWith('m1', 'User request', 'X@Y.GR'),
    )
  })

  it('shows the failure inside the dialog', async () => {
    suspendMobileUserAction.mockResolvedValue({ ok: false, errorKey: 'errors.forbidden' })
    const user = renderIntl(<MobileUserActions id="m1" email="x@y.gr" status="ACTIVE" />)

    await user.click(screen.getByRole('button', { name: 'Suspend' }))
    await user.type(screen.getByLabelText(/Reason/), 'Abuse')
    await user.click(within(dialog()).getByRole('button', { name: 'Suspend account' }))

    expect(await screen.findByRole('alert')).toBeVisible()
  })
})

describe('OperatorMembersTable', () => {
  const members = [
    { userId: 'me', email: 'me@park.gr', role: 'ADMIN', createdAt: '2026-01-05T10:00:00Z' },
    { userId: 'u2', email: 'staff@park.gr', role: 'STAFF', createdAt: '2026-02-05T10:00:00Z' },
  ]

  function table(props: { canGrantRoles: boolean; operatorStatus?: 'VERIFIED' | 'PENDING' }) {
    return (
      <OperatorMembersTable
        operatorId="op-1"
        operatorStatus={props.operatorStatus ?? 'VERIFIED'}
        members={members}
        canGrantRoles={props.canGrantRoles}
        currentUserId="me"
      />
    )
  }

  it('labels the columns and gives members row actions only when roles may be granted', () => {
    renderIntl(table({ canGrantRoles: true }))

    expect(screen.getByRole('columnheader', { name: 'Email' })).toBeVisible()
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument()
    const staffRow = screen.getByRole('row', { name: /staff@park.gr/ })
    expect(within(staffRow).getByRole('button', { name: 'Change role' })).toBeVisible()
    expect(within(staffRow).getByRole('button', { name: 'Remove' })).toBeVisible()
  })

  it('shows a self note for the signed-in admin, who is also the sole admin', () => {
    renderIntl(table({ canGrantRoles: true }))

    const selfRow = screen.getByRole('row', { name: /me@park.gr/ })
    expect(within(selfRow).getByText('This is you')).toBeVisible()
    expect(within(selfRow).queryByRole('button')).not.toBeInTheDocument()
  })

  it('offers no actions at all without the role-grant permission', () => {
    renderIntl(table({ canGrantRoles: false }))

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('changes a member role through the dialog', async () => {
    changeOperatorMemberRoleAction.mockResolvedValue({ ok: true })
    const user = renderIntl(table({ canGrantRoles: true }))

    await user.click(screen.getByRole('button', { name: 'Change role' }))
    expect(within(dialog()).getByRole('button', { name: 'Save' })).toBeDisabled()
    await user.selectOptions(screen.getByLabelText('Role'), 'ADMIN')
    await user.click(within(dialog()).getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(changeOperatorMemberRoleAction).toHaveBeenCalledWith('op-1', 'u2', 'ADMIN'),
    )
  })

  it('removes a member only after confirming', async () => {
    removeOperatorMemberAction.mockResolvedValue({ ok: true })
    const user = renderIntl(table({ canGrantRoles: true }))

    await user.click(screen.getByRole('button', { name: 'Remove' }))
    expect(removeOperatorMemberAction).not.toHaveBeenCalled()
    await user.click(within(dialog()).getByRole('button', { name: 'Remove member' }))

    await waitFor(() => expect(removeOperatorMemberAction).toHaveBeenCalledWith('op-1', 'u2'))
  })
})

const entitlements = {
  maxFacilities: 5,
  maxTariffPlans: null,
  maxStaffSeats: 3,
  features: [],
  commissionBps: 250,
  analytics: ALL_ANALYTICS_SECTIONS,
}

const planViews: OperatorPlanView[] = [
  {
    id: 'plan-1',
    code: 'starter',
    name: 'Starter',
    description: null,
    priceCents: 2900,
    currency: 'EUR',
    interval: 'MONTHLY',
    entitlements,
    isPublic: true,
    sortOrder: 0,
    trialDays: null,
    lifecycleStatus: 'ACTIVE',
    subscribers: 0,
  },
]

const operatorSubscription: OperatorSubscriptionView = {
  operatorId: 'op-1',
  entitlements,
  usage: { facilities: 2, tariffPlans: 1, staffSeats: 1 },
  source: 'default',
  planCode: null,
  planName: null,
  subscriptionId: null,
  status: null,
  planId: null,
  currentPeriodStart: null,
  currentPeriodEnd: null,
  trialEndsAt: null,
  cancelAtPeriodEnd: false,
  providerSubscriptionId: null,
  entitlementOverride: null,
}

describe('OperatorSubscriptionPanel', () => {
  it('shows the current terms and usage against limits', () => {
    renderIntl(
      <OperatorSubscriptionPanel
        operatorId="op-1"
        subscription={operatorSubscription}
        plans={planViews}
      />,
    )

    expect(screen.getByRole('region', { name: 'Subscription' })).toBeVisible()
    const usage = screen.getByRole('table')
    expect(within(usage).getByRole('columnheader', { name: 'Resource' })).toBeVisible()
    expect(within(usage).getByText('2 / 5')).toBeVisible()
  })

  it('assigns a plan only after one is chosen and reports it saved', async () => {
    assignOperatorPlanAction.mockResolvedValue({ ok: true })
    const user = renderIntl(
      <OperatorSubscriptionPanel
        operatorId="op-1"
        subscription={operatorSubscription}
        plans={planViews}
      />,
    )

    const save = screen.getByRole('button', { name: 'Save subscription' })
    expect(save).toBeDisabled()
    await user.selectOptions(screen.getByLabelText('Plan'), 'plan-1')
    await user.click(save)

    await waitFor(() =>
      expect(assignOperatorPlanAction).toHaveBeenCalledWith('op-1', 'plan-1', 'ACTIVE'),
    )
    expect(await screen.findByText('Subscription saved.')).toBeVisible()
  })

  it('sends a null override when nothing is ticked and surfaces a refusal', async () => {
    setOperatorOverrideAction.mockResolvedValue({ ok: false, errorKey: 'errors.genericError' })
    const user = renderIntl(
      <OperatorSubscriptionPanel
        operatorId="op-1"
        subscription={operatorSubscription}
        plans={planViews}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save override' }))

    await waitFor(() => expect(setOperatorOverrideAction).toHaveBeenCalledWith('op-1', null))
    expect(await screen.findByRole('alert')).toBeVisible()
  })

  it('reveals a limit input, named after the quota, once its checkbox is ticked', async () => {
    const user = renderIntl(
      <OperatorSubscriptionPanel
        operatorId="op-1"
        subscription={operatorSubscription}
        plans={planViews}
      />,
    )

    await user.click(screen.getByRole('checkbox', { name: 'Facilities' }))
    expect(screen.getByRole('spinbutton', { name: 'Facilities' })).toBeEnabled()
  })
})

const driverBase: DriverSubscriptionDetail = {
  userId: 'u1',
  entitlements: {
    bookingDiscountBps: null,
    bookingFeeWaived: false,
    freeCancellations: 0,
    features: [],
  },
  source: 'free',
  planCode: null,
  planName: null,
  subscriptionId: null,
  status: null,
  planId: null,
  currentPeriodStart: null,
  currentPeriodEnd: null,
  trialEndsAt: null,
  cancelAtPeriodEnd: false,
  providerSubscriptionId: null,
  entitlementOverride: null,
}

describe('DriverSubscriptionPanel', () => {
  const plans = [{ id: 'dp1', code: 'plus', name: 'Plus', priceCents: 499, currency: 'EUR' }]

  it('explains the free tier and that an override needs a plan', () => {
    renderIntl(<DriverSubscriptionPanel userId="u1" subscription={driverBase} plans={plans} />)

    expect(screen.getByText(/on the free tier/)).toBeVisible()
    expect(screen.getByText(/Assign this rider a plan first/)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Save override' })).not.toBeInTheDocument()
  })

  it('assigns the selected plan and status', async () => {
    assignDriverSubscriptionAction.mockResolvedValue({ ok: true })
    const user = renderIntl(
      <DriverSubscriptionPanel userId="u1" subscription={driverBase} plans={plans} />,
    )

    await user.click(screen.getByRole('button', { name: 'Save subscription' }))

    await waitFor(() =>
      expect(assignDriverSubscriptionAction).toHaveBeenCalledWith('u1', 'dp1', 'ACTIVE'),
    )
  })

  it('tells the admin to create a plan first when none exists', () => {
    renderIntl(<DriverSubscriptionPanel userId="u1" subscription={driverBase} plans={[]} />)

    expect(screen.getByText(/No active driver plan exists yet/)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Save subscription' })).not.toBeInTheDocument()
  })

  it('saves and clears an override on a subscribed driver', async () => {
    setDriverEntitlementOverrideAction.mockResolvedValue({ ok: true })
    const subscribed: DriverSubscriptionDetail = {
      ...driverBase,
      subscriptionId: 'sub-1',
      planId: 'dp1',
      planName: 'Plus',
      status: 'ACTIVE',
      source: 'subscription+override',
      entitlementOverride: { bookingFeeWaived: true },
    }
    const user = renderIntl(
      <DriverSubscriptionPanel userId="u1" subscription={subscribed} plans={plans} />,
    )

    await user.click(screen.getByRole('button', { name: 'Clear override' }))
    await waitFor(() => expect(setDriverEntitlementOverrideAction).toHaveBeenCalledWith('u1', null))
  })
})

describe('DetailSkeleton', () => {
  it('is hidden from assistive tech and mirrors rail plus section cards', () => {
    const { container } = render(<DetailSkeleton sections={2} facts={3} />)

    const root = container.firstElementChild
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(root?.querySelectorAll('.pt-col > section')).toHaveLength(2)
    expect(root?.querySelectorAll('.pt-kv__item')).toHaveLength(3)
  })
})
