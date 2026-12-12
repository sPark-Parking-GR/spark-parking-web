// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import en from '../../messages/en.json'
import { ToastProvider } from '@/components/portal/Toast'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn(), push: vi.fn() }),
}))
vi.mock('@/lib/team-actions', () => ({
  inviteMemberAction: vi.fn(),
  changeMemberRoleAction: vi.fn(),
  setMemberScopesAction: vi.fn(),
  removeMemberAction: vi.fn(),
}))
vi.mock('@/lib/invite-actions', () => ({
  resendInviteAction: vi.fn(),
}))
vi.mock('@/lib/admin-invite-actions', () => ({
  sendAdminInviteAction: vi.fn(),
  resendAdminInviteAction: vi.fn(),
  revokeAdminInviteAction: vi.fn(),
}))

import { AdminInviteForm } from './AdminInviteForm'
import { InviteStatusPill } from './InviteStatusPill'
import { ResendInviteButton } from './ResendInviteButton'
import { resendInviteAction } from '@/lib/invite-actions'
import { RevokeAdminInviteButton } from './RevokeAdminInviteButton'
import { TeamInviteForm } from './TeamInviteForm'
import { DataTable } from './portal/DataTable'

function renderIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <ToastProvider>{ui}</ToastProvider>
    </NextIntlClientProvider>,
  )
}

afterEach(cleanup)

describe('DataTable', () => {
  const columns = [
    { id: 'a', header: 'Email', kind: 'primary' as const, cell: (r: { e: string }) => r.e },
    { id: 'x', header: 'Actions', kind: 'actions' as const, cell: () => <button>Go</button> },
  ]
  const empty = { icon: null, title: 'Nothing here' }

  it('renders rows with column headers and a visually hidden actions header', () => {
    renderIntl(
      <DataTable
        id="t"
        title="People"
        rows={[{ e: 'a@b.c' }]}
        rowKey={(r) => r.e}
        columns={columns}
        empty={empty}
      />,
    )
    expect(screen.getByRole('region', { name: 'People' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Email' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Go' })).toBeInTheDocument()
  })

  it('shows the empty state instead of a table', () => {
    renderIntl(
      <DataTable
        id="t"
        title="People"
        rows={[]}
        rowKey={() => ''}
        columns={columns}
        empty={empty}
      />,
    )
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})

describe('InviteStatusPill', () => {
  it('shows the given label', () => {
    renderIntl(<InviteStatusPill status="PENDING" label="Pending" />)
    expect(screen.getByText('Pending')).toBeInTheDocument()
  })
})

describe('invite forms', () => {
  it('renders the admin invite fields and submit', () => {
    renderIntl(<AdminInviteForm />)
    expect(screen.getByRole('textbox', { name: /^Email/ })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /Display name/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send invite' })).toBeEnabled()
  })

  it('locks the team invite and offers an upgrade when no seats are left', () => {
    renderIntl(<TeamInviteForm hasSeatHeadroom={false} />)
    expect(screen.getByRole('button', { name: 'Send invite' })).toBeDisabled()
    expect(screen.getByRole('link', { name: 'Upgrade your plan' })).toHaveAttribute(
      'href',
      '/dashboard/billing',
    )
    expect(screen.getByRole('combobox', { name: 'Role' })).toHaveValue('STAFF')
  })
})

describe('confirm dialog', () => {
  it('opens from the revoke trigger and closes on Cancel', async () => {
    const user = userEvent.setup()
    renderIntl(<RevokeAdminInviteButton id="i1" />)
    await user.click(screen.getByRole('button', { name: 'Revoke' }))
    const dialog = screen.getByRole('dialog', { name: 'Revoke invite' })
    expect(within(dialog).getByRole('button', { name: 'Revoke invite' })).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
  it('asks before resending an onboarding invite, then closes once delivered', async () => {
    const user = userEvent.setup()
    vi.mocked(resendInviteAction).mockResolvedValueOnce({ ok: true, delivered: true })
    renderIntl(<ResendInviteButton id="i1" />)
    await user.click(screen.getByRole('button', { name: 'Resend' }))
    expect(resendInviteAction).not.toHaveBeenCalled()
    const dialog = screen.getByRole('dialog', { name: 'Resend invite' })
    await user.click(within(dialog).getByRole('button', { name: 'Resend invite' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(resendInviteAction).toHaveBeenCalledTimes(1)
  })

  it('keeps the resend dialog open with a warning when delivery fails', async () => {
    const user = userEvent.setup()
    vi.mocked(resendInviteAction).mockResolvedValueOnce({ ok: true, delivered: false })
    renderIntl(<ResendInviteButton id="i1" />)
    await user.click(screen.getByRole('button', { name: 'Resend' }))
    const dialog = screen.getByRole('dialog', { name: 'Resend invite' })
    await user.click(within(dialog).getByRole('button', { name: 'Resend invite' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Still could not send. The previous link no longer works.',
    )
  })
})
