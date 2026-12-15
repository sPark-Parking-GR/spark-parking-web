// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '../../../messages/en.json'

const refresh = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, replace: vi.fn(), push: vi.fn() }),
  usePathname: () => '/admin/things',
  useSearchParams: () => new URLSearchParams(''),
}))

import { DataTable } from './DataTable'
import { ToastProvider } from './Toast'
import type { BulkAction } from './selection'

interface Row {
  id: string
  name: string
  open: boolean
}

const rows: Row[] = [
  { id: 'a', name: 'Alpha', open: true },
  { id: 'b', name: 'Beta', open: true },
  { id: 'c', name: 'Gamma', open: false },
]

function renderTable(actions: BulkAction[], ui?: (table: ReactElement) => ReactElement) {
  const table = (
    <DataTable
      id="things"
      title="Things"
      rows={rows}
      rowKey={(row) => row.id}
      columns={[
        { id: 'name', header: 'Name', kind: 'primary', cell: (row) => row.name },
        { id: 'actions', header: 'Actions', kind: 'actions', cell: () => <span>x</span> },
      ]}
      bulk={{
        storageKey: 'test:things',
        name: (row) => row.name,
        selectable: (row) => row.open,
        actions,
      }}
    />
  )
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <ToastProvider>{ui ? ui(table) : table}</ToastProvider>
    </NextIntlClientProvider>,
  )
}

const action = (over: Partial<BulkAction> = {}): BulkAction => ({
  id: 'revoke',
  label: 'Revoke',
  run: vi.fn(async () => ({ ok: true }) as const),
  success: 'onboarding.bulk.revokeDone',
  ...over,
})

beforeEach(() => sessionStorage.clear())
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('DataTable bulk selection', () => {
  it('shows no toolbar until a row is picked, then the count and the actions', async () => {
    const user = userEvent.setup()
    renderTable([action()])
    expect(screen.queryByRole('toolbar')).toBeNull()

    await user.click(screen.getByRole('checkbox', { name: 'Select Alpha' }))

    const bar = screen.getByRole('toolbar', { name: 'Bulk actions' })
    expect(within(bar).getByText('1 selected')).toBeInTheDocument()
    expect(within(bar).getByRole('button', { name: 'Revoke' })).toBeInTheDocument()
  })

  it('leaves rows the operations cannot apply to without a checkbox', () => {
    renderTable([action()])
    expect(screen.queryByRole('checkbox', { name: 'Select Gamma' })).toBeNull()
  })

  it('select-all picks only the selectable rows and goes indeterminate for a partial pick', async () => {
    const user = userEvent.setup()
    renderTable([action()])
    const [headerCheck] = screen.getAllByRole('checkbox', { name: 'Select all on this page' })
    expect(headerCheck).toBeDefined()

    await user.click(screen.getByRole('checkbox', { name: 'Select Alpha' }))
    expect((headerCheck as HTMLInputElement).indeterminate).toBe(true)

    await user.click(headerCheck as HTMLInputElement)
    expect(screen.getByText('2 selected')).toBeInTheDocument()
  })

  it('runs an action over the selected ids, then clears and refreshes', async () => {
    const user = userEvent.setup()
    const run = vi.fn(async () => ({ ok: true }) as const)
    renderTable([action({ run })])

    await user.click(screen.getByRole('checkbox', { name: 'Select Alpha' }))
    await user.click(screen.getByRole('checkbox', { name: 'Select Beta' }))
    await user.click(screen.getByRole('button', { name: 'Revoke' }))

    await waitFor(() => expect(run).toHaveBeenCalledWith(['a', 'b']))
    await waitFor(() => expect(screen.queryByRole('toolbar')).toBeNull())
    expect(refresh).toHaveBeenCalled()
  })

  it('asks first for a confirm-gated action and does nothing on cancel', async () => {
    const user = userEvent.setup()
    const run = vi.fn(async () => ({ ok: true }) as const)
    renderTable([
      action({
        run,
        tone: 'danger',
        confirm: { title: 'Revoke invites', text: 'onboarding.bulk.revokeText' },
      }),
    ])

    await user.click(screen.getByRole('checkbox', { name: 'Select Alpha' }))
    await user.click(screen.getByRole('button', { name: 'Revoke' }))

    const dialog = await screen.findByRole('dialog', { name: 'Revoke invites' })
    expect(run).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(run).not.toHaveBeenCalled()
    expect(screen.getByText('1 selected')).toBeInTheDocument()
  })

  it('keeps the selection and reports the error when an action fails', async () => {
    const user = userEvent.setup()
    renderTable([
      action({ run: vi.fn(async () => ({ ok: false, error: '1 of 2 done.' }) as const) }),
    ])

    await user.click(screen.getByRole('checkbox', { name: 'Select Alpha' }))
    await user.click(screen.getByRole('button', { name: 'Revoke' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('1 of 2 done.')
    expect(screen.getByText('1 selected')).toBeInTheDocument()
  })

  it('refuses a selection larger than the action allows without calling it', async () => {
    const user = userEvent.setup()
    const run = vi.fn(async () => ({ ok: true }) as const)
    renderTable([action({ run, max: 1 })])

    await user.click(screen.getByRole('checkbox', { name: 'Select Alpha' }))
    await user.click(screen.getByRole('checkbox', { name: 'Select Beta' }))
    await user.click(screen.getByRole('button', { name: 'Revoke' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Select at most 1 rows')
    expect(run).not.toHaveBeenCalled()
  })

  it('keeps picks across a remount, as when paging', async () => {
    const user = userEvent.setup()
    const first = renderTable([action()])
    await user.click(screen.getByRole('checkbox', { name: 'Select Alpha' }))
    first.unmount()

    renderTable([action()])
    expect(await screen.findByText('1 selected')).toBeInTheDocument()
  })
})
