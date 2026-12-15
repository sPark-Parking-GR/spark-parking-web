// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider, createTranslator } from 'next-intl'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '../../messages/en.json'

const replace = vi.hoisted(() => vi.fn())
const refresh = vi.hoisted(() => vi.fn())
const search = vi.hoisted(() => ({ current: '' }))
const approveRequestAction = vi.hoisted(() => vi.fn())
const rejectRequestAction = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, replace, push: vi.fn() }),
  usePathname: () => '/admin/users',
  useSearchParams: () => new URLSearchParams(search.current),
}))

vi.mock('next-intl/server', () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: 'en', messages, namespace: namespace as never }),
  getLocale: async () => 'en',
}))

vi.mock('@/lib/lifecycle-actions', () => ({ approveRequestAction, rejectRequestAction }))
vi.mock('./SuspendOperatorButton', () => ({
  SuspendOperatorButton: ({ id }: { id: string }) => <button type="button">Suspend {id}</button>,
}))
vi.mock('./ReactivateOperatorButton', () => ({
  ReactivateOperatorButton: ({ id }: { id: string }) => (
    <button type="button">Reactivate {id}</button>
  ),
}))
vi.mock('./VerifyOperatorButton', () => ({
  VerifyOperatorButton: ({ id }: { id: string }) => <button type="button">Verify {id}</button>,
}))
vi.mock('./LifecycleActionButton', () => ({
  LifecycleActionButton: ({ action, resourceLabel }: { action: string; resourceLabel: string }) => (
    <button type="button">
      {action} {resourceLabel}
    </button>
  ),
}))

import { ApprovalsTable } from './ApprovalsTable'
import { ApproveRequestButton } from './ApproveRequestButton'
import { AuditFilters } from './AuditFilters'
import { MobileUsersFilters } from './MobileUsersFilters'
import { MobileUsersTable } from './MobileUsersTable'
import { OperatorsTable } from './OperatorsTable'
import { RejectRequestButton } from './RejectRequestButton'
import { TrashFilters } from './TrashFilters'
import { TrashTable } from './TrashTable'
import { UsersFilters } from './UsersFilters'
import { UsersTable } from './UsersTable'
import type { OperatorSummary } from '@/lib/operator-actions'
import type { IdentityUserSummary } from '@/lib/identity-types'
import type { MobileUserSummary } from '@/lib/mobile-user-schema'
import type { LifecycleApprovalRequest, LifecycleTrashItem } from '@/lib/lifecycle-api'

function renderIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  )
}

beforeEach(() => {
  search.current = ''
})

afterEach(() => {
  cleanup()
  replace.mockReset()
  refresh.mockReset()
  approveRequestAction.mockReset()
  rejectRequestAction.mockReset()
})

const operators: OperatorSummary[] = [
  {
    id: 'o1',
    legalName: 'Central Park IKE',
    taxId: 'EL111111111',
    recentBookings: 12,
    subscription: {
      planCode: 'pro',
      planName: 'Pro',
      status: 'TRIALING',
      trialEndsAt: '2026-12-30T00:00:00Z',
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
    },
    verifiedAt: '2026-01-06T10:00:00Z',
    name: 'Central Park',
    status: 'VERIFIED',
    lifecycleStatus: 'ACTIVE',
    facilityCount: 3,
    memberCount: 4,
    createdAt: '2026-01-05T10:00:00Z',
  },
  {
    id: 'o2',
    legalName: null,
    taxId: null,
    recentBookings: 0,
    subscription: null,
    verifiedAt: '2026-02-06T10:00:00Z',
    name: 'Harbour Lots',
    status: 'SUSPENDED',
    lifecycleStatus: 'ARCHIVED',
    facilityCount: 1,
    memberCount: 2,
    createdAt: '2026-02-05T10:00:00Z',
  },
  {
    id: 'o3',
    legalName: null,
    taxId: 'EL333333333',
    recentBookings: 0,
    subscription: null,
    verifiedAt: null,
    name: 'Agora Garage',
    status: 'PENDING',
    lifecycleStatus: 'ACTIVE',
    facilityCount: 0,
    memberCount: 1,
    createdAt: '2026-03-05T10:00:00Z',
  },
]

describe('OperatorsTable', () => {
  it('links each operator, shows role-gated actions and the count', () => {
    renderIntl(<OperatorsTable items={operators} canWrite />)

    expect(screen.getByRole('link', { name: 'Central Park' })).toHaveAttribute(
      'href',
      '/admin/operators/o1',
    )
    expect(screen.getByRole('button', { name: 'Suspend o1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reactivate o2' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Verify o3' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Business' })).toHaveAttribute('scope', 'col')
  })

  it('hides write actions without permission', () => {
    renderIntl(<OperatorsTable items={operators} canWrite={false} />)
    expect(
      screen.queryByRole('button', { name: /Suspend|Reactivate|Verify/ }),
    ).not.toBeInTheDocument()
  })

  it('shows the live plan, a trial end, the legal name and recent bookings', () => {
    renderIntl(<OperatorsTable items={operators} canWrite />)

    const row = screen.getByRole('link', { name: 'Central Park' }).closest('tr')!
    expect(within(row).getByText('Central Park IKE')).toBeInTheDocument()
    expect(within(row).getByText('Pro')).toBeInTheDocument()
    expect(within(row).getByText('Trial until 30 Dec 2026')).toBeInTheDocument()
    expect(within(row).getByText('12')).toBeInTheDocument()
  })

  it('searches legal name and tax ID as well as the business name', async () => {
    const user = userEvent.setup()
    renderIntl(<OperatorsTable items={operators} canWrite />)

    await user.type(screen.getByRole('searchbox', { name: 'Search operators…' }), 'el3333')
    expect(screen.getByRole('link', { name: 'Agora Garage' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Central Park' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Harbour Lots' })).not.toBeInTheDocument()
  })

  it('filters by lifecycle state', async () => {
    const user = userEvent.setup()
    renderIntl(<OperatorsTable items={operators} canWrite />)

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Filter by lifecycle' }),
      'ARCHIVED',
    )
    expect(screen.getByRole('link', { name: 'Harbour Lots' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Central Park' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Agora Garage' })).not.toBeInTheDocument()
  })

  it('filters by name and status, then clears from the empty state', async () => {
    const user = userEvent.setup()
    renderIntl(<OperatorsTable items={operators} canWrite />)

    await user.type(screen.getByRole('searchbox', { name: 'Search operators…' }), 'harbour')
    expect(screen.queryByRole('link', { name: 'Central Park' })).not.toBeInTheDocument()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by status' }), 'PENDING')
    expect(screen.getByText('No operators match your search or filters.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(screen.getByRole('link', { name: 'Central Park' })).toBeInTheDocument()
  })
})

describe('UsersTable', () => {
  const users: IdentityUserSummary[] = [
    {
      id: 'u1',
      email: 'anna@example.com',
      displayName: 'Anna',
      role: 'OPERATOR_ADMIN',
      emailVerified: true,
      lifecycleStatus: 'ACTIVE',
      anonymisedAt: null,
      createdAt: '2026-01-05T10:00:00Z',
      memberships: [{ operatorId: 'o1', operatorName: 'Central Park', role: 'ADMIN' }] as never,
    },
    {
      id: 'u2',
      email: 'gone@example.com',
      displayName: null,
      role: 'USER',
      emailVerified: false,
      lifecycleStatus: 'PURGED',
      anonymisedAt: '2026-02-01T10:00:00Z',
      createdAt: '2026-01-06T10:00:00Z',
      memberships: [],
    },
  ]

  it('renders rows with linked users, status pills and the anonymised marker', async () => {
    renderIntl(await UsersTable({ items: users }))

    expect(screen.getByRole('link', { name: 'Anna' })).toHaveAttribute('href', '/admin/users/u1')
    expect(screen.getByText('anna@example.com')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'gone@example.com' })).toBeInTheDocument()
    expect(screen.getByText('Operator admin')).toBeInTheDocument()
    expect(screen.getByText('Anonymised')).toBeInTheDocument()
    expect(screen.getByText('Central Park')).toBeInTheDocument()
    expect(screen.getAllByRole('columnheader')).toHaveLength(5)
  })
})

describe('MobileUsersTable', () => {
  const items: MobileUserSummary[] = [
    {
      id: 'm1',
      email: 'rider@example.com',
      displayName: null,
      status: 'SUSPENDED',
      methods: ['google', 'password'],
      createdAt: '2026-01-05T10:00:00Z',
      lastActiveAt: null,
      bookingCount: 12,
    } as MobileUserSummary,
  ]

  it('shows methods, status and a never-active marker', async () => {
    renderIntl(await MobileUsersTable({ items }))

    expect(screen.getByRole('link', { name: 'rider@example.com' })).toHaveAttribute(
      'href',
      '/admin/mobile-users/m1',
    )
    expect(screen.getByText('Suspended')).toBeInTheDocument()
    expect(screen.getByText('Google')).toBeInTheDocument()
    expect(screen.getByText('Never')).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
  })
})

describe('ApprovalsTable', () => {
  const approvals: LifecycleApprovalRequest[] = [
    {
      id: 'a1',
      action: 'purge',
      resourceType: 'facility',
      resourceId: 'facility-0001-xyz',
      reason: 'Closed down',
      requestedBy: 'me',
      requestedByRole: 'PLATFORM_ADMIN',
      status: 'PENDING',
      expiresAt: '2026-12-05T10:00:00Z',
      decidedBy: null,
      decidedAt: null,
      decisionReason: null,
      createdAt: '2026-11-30T10:00:00Z',
    },
    {
      id: 'a2',
      action: 'purge',
      resourceType: 'operator',
      resourceId: 'operator-0002-xyz',
      reason: 'Duplicate',
      requestedBy: 'someone-else',
      requestedByRole: 'PLATFORM_ADMIN',
      status: 'PENDING',
      expiresAt: '2026-12-05T10:00:00Z',
      decidedBy: null,
      decidedAt: null,
      decisionReason: null,
      createdAt: '2026-11-30T10:00:00Z',
    },
  ]

  it('blocks self-approval but still allows rejecting', async () => {
    renderIntl(await ApprovalsTable({ items: approvals, currentUserId: 'me' }))

    const [own, other] = screen.getAllByRole('row').slice(1)
    expect(within(own!).queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument()
    expect(within(own!).getByText(/You requested this purge/)).toBeInTheDocument()
    expect(within(own!).getByRole('button', { name: 'Reject' })).toBeInTheDocument()
    expect(within(other!).getByRole('button', { name: 'Approve' })).toBeInTheDocument()
  })
})

describe('ApproveRequestButton', () => {
  it('confirms in a dialog and refreshes on success', async () => {
    const user = userEvent.setup()
    approveRequestAction.mockResolvedValue({ ok: true })
    renderIntl(<ApproveRequestButton id="a1" resourceLabel="Facility · 1234" />)

    await user.click(screen.getByRole('button', { name: 'Approve' }))
    const dialog = screen.getByRole('dialog', { name: 'Approve purge' })
    await user.click(within(dialog).getByRole('button', { name: 'Approve purge' }))

    await waitFor(() => expect(approveRequestAction).toHaveBeenCalledWith('a1'))
    await waitFor(() => expect(refresh).toHaveBeenCalled())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows the failure as an alert and keeps the dialog open', async () => {
    const user = userEvent.setup()
    approveRequestAction.mockResolvedValue({ ok: false, errorKey: 'cancel', detail: 'Expired' })
    renderIntl(<ApproveRequestButton id="a1" resourceLabel="Facility · 1234" />)

    await user.click(screen.getByRole('button', { name: 'Approve' }))
    await user.click(screen.getByRole('button', { name: 'Approve purge' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Expired')
    expect(refresh).not.toHaveBeenCalled()
  })

  it('closes with Escape', async () => {
    const user = userEvent.setup()
    renderIntl(<ApproveRequestButton id="a1" resourceLabel="x" />)
    await user.click(screen.getByRole('button', { name: 'Approve' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('RejectRequestButton', () => {
  it('requires a reason before rejecting', async () => {
    const user = userEvent.setup()
    rejectRequestAction.mockResolvedValue({ ok: true })
    renderIntl(<RejectRequestButton id="a1" resourceLabel="Facility · 1234" />)

    await user.click(screen.getByRole('button', { name: 'Reject' }))
    const dialog = screen.getByRole('dialog')
    const confirm = within(dialog).getByRole('button', { name: 'Reject request' })
    expect(confirm).toBeDisabled()
    expect(within(dialog).getByText('A reason is required.')).toBeInTheDocument()

    await user.type(
      within(dialog).getByRole('textbox', { name: 'Reason for rejection' }),
      '  Not needed ',
    )
    expect(confirm).toBeEnabled()
    await user.click(confirm)

    await waitFor(() => expect(rejectRequestAction).toHaveBeenCalledWith('a1', 'Not needed'))
    await waitFor(() => expect(refresh).toHaveBeenCalled())
  })
})

describe('TrashTable', () => {
  const soon = new Date(Date.now() + 2 * 86_400_000).toISOString()
  const items: LifecycleTrashItem[] = [
    {
      id: 't1',
      resourceType: 'facility',
      name: 'Old Lot',
      status: 'ARCHIVED',
      reason: null,
      changedAt: '2026-11-01T10:00:00Z',
      changedBy: null,
      purgeAfter: null,
    },
    {
      id: 't2',
      resourceType: 'operator',
      name: 'Gone Ltd',
      status: 'TOMBSTONED',
      reason: 'Fraud',
      changedAt: null,
      changedBy: null,
      purgeAfter: soon,
    },
  ]

  it('offers actions by status and permission', async () => {
    renderIntl(await TrashTable({ items, canWrite: true, canPurge: true }))

    expect(screen.getByRole('button', { name: 'restore Old Lot' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'tombstone Old Lot' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'purge Gone Ltd' })).toBeInTheDocument()
    expect(screen.getByText('Purges in 2 days')).toBeInTheDocument()
    expect(screen.getByText('Fraud')).toBeInTheDocument()
  })

  it('hides destructive actions without purge permission', async () => {
    renderIntl(await TrashTable({ items, canWrite: true, canPurge: false }))
    expect(screen.queryByRole('button', { name: /^(tombstone|purge)/ })).not.toBeInTheDocument()
  })
})

describe('filters', () => {
  it('UsersFilters writes the role to the URL and drops skip', async () => {
    const user = userEvent.setup()
    search.current = 'skip=40&q=ann'
    renderIntl(<UsersFilters />)

    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by role' }), 'USER')
    expect(replace).toHaveBeenCalledWith('/admin/users?q=ann&role=USER', { scroll: false })
  })

  it('UsersFilters defaults the status to Active', () => {
    renderIntl(<UsersFilters />)
    expect(screen.getByRole('combobox', { name: 'Filter by status' })).toHaveValue('ACTIVE')
  })

  it('MobileUsersFilters, TrashFilters and AuditFilters label their selects', () => {
    renderIntl(
      <>
        <MobileUsersFilters />
        <TrashFilters />
        <AuditFilters />
      </>,
    )
    expect(screen.getByRole('combobox', { name: 'Filter by sign-in method' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Filter by resource type' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Filter by action' })).toBeInTheDocument()
  })
})
