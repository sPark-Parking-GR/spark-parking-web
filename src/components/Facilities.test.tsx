// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '../../messages/en.json'
import { ToastProvider } from '@/components/portal/Toast'
import type { AdminFacility, AdminFacilityListItem, ManagersResponse } from '@/lib/api'

const refresh = vi.hoisted(() => vi.fn())
const replace = vi.hoisted(() => vi.fn())
const search = vi.hoisted(() => ({ current: '' }))
const bulkFacilityAction = vi.hoisted(() => vi.fn())
const getFacilityTariffAssignmentsAction = vi.hoisted(() => vi.fn())
const updateFacilityAction = vi.hoisted(() => vi.fn())
const createFacilityAction = vi.hoisted(() => vi.fn())
const updateFacilityLiveAction = vi.hoisted(() => vi.fn())
const deleteFacilityAction = vi.hoisted(() => vi.fn())
const updateFacilityManagersAction = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, replace, push: vi.fn() }),
  usePathname: () => '/admin/facilities/f1',
  useSearchParams: () => new URLSearchParams(search.current),
}))

vi.mock('@/lib/facility-actions', () => ({
  bulkFacilityAction,
  getFacilityTariffAssignmentsAction,
  updateFacilityAction,
  createFacilityAction,
  updateFacilityLiveAction,
  deleteFacilityAction,
  updateFacilityManagersAction,
  fetchMapFacilitiesAction: vi.fn(),
}))

vi.mock('@/lib/tariff-actions', () => ({ updateTariffPlanManagersAction: vi.fn() }))

import { FacilitiesManager } from './FacilitiesManager'
import { FacilityCardGrid } from './FacilityCardGrid'
import { FacilityDetailTabs } from './FacilityDetailTabs'
import { FacilityFilters } from './FacilityFilters'
import { FacilityForm } from './FacilityForm'
import { DeleteFacilityButton } from './DeleteFacilityButton'
import { ManagersPanel } from './ManagersPanel'
import { PublishFacilityToggle } from './PublishFacilityToggle'

function renderIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ToastProvider>{ui}</ToastProvider>
    </NextIntlClientProvider>,
  )
}

const ITEMS: AdminFacilityListItem[] = [
  {
    id: 'f1',
    name: 'Central Garage',
    address: '1 Ermou St',
    totalCapacity: 120,
    onlineQuota: 40,
    isActive: true,
    isPublished: false,
    kind: 'BUSINESS',
    source: 'MANUAL',
    operatorId: 'o1',
    operatorName: 'Park Co',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'f2',
    name: 'Harbour Lot',
    address: '2 Port Rd',
    totalCapacity: 50,
    onlineQuota: 10,
    isActive: false,
    isPublished: false,
    kind: 'FREE_PUBLIC',
    source: 'OSM',
    operatorId: null,
    operatorName: null,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
]

const FACILITY: AdminFacility = {
  id: 'f1',
  operatorId: 'o1',
  kind: 'BUSINESS',
  name: 'Central Garage',
  address: '1 Ermou St',
  lat: 37.97,
  lng: 23.72,
  totalCapacity: 120,
  onlineQuota: 40,
  bookedOnlineSpots: 10,
  vehicleTypes: ['car'],
  heightRestrictionCm: null,
  openingHours: { is24h: true },
  amenities: [],
  cancellationPolicy: '',
  isActive: true,
  isPublished: true,
  rank: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
}

beforeEach(() => {
  window.sessionStorage.clear()
  window.localStorage.clear()
  bulkFacilityAction.mockResolvedValue({ ok: true })
})

afterEach(() => {
  cleanup()
  for (const fn of [
    refresh,
    replace,
    bulkFacilityAction,
    getFacilityTariffAssignmentsAction,
    updateFacilityAction,
    createFacilityAction,
    updateFacilityLiveAction,
    deleteFacilityAction,
    updateFacilityManagersAction,
  ]) {
    fn.mockReset()
  }
  search.current = ''
})

describe('FacilitiesManager', () => {
  it('lists facilities as a table with labelled columns and row links', () => {
    renderIntl(<FacilitiesManager items={ITEMS} tariffPlans={[]} />)

    expect(screen.getByRole('columnheader', { name: 'Operator' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Central Garage' })).toHaveAttribute(
      'href',
      '/admin/facilities/f1',
    )
    expect(screen.getByText('No operator')).toBeInTheDocument()
    expect(screen.getByText('40/120')).toBeInTheDocument()
  })

  it('shows the bulk bar once rows are selected and clears it again', async () => {
    const user = userEvent.setup()
    renderIntl(<FacilitiesManager items={ITEMS} tariffPlans={[]} />)

    expect(screen.queryByRole('toolbar')).toBeNull()
    await user.click(screen.getByRole('checkbox', { name: 'Select all on this page' }))

    const bar = screen.getByRole('toolbar', { name: 'Bulk actions' })
    expect(within(bar).getByText('2 selected')).toBeInTheDocument()

    await user.click(within(bar).getByRole('button', { name: 'Clear' }))
    expect(screen.queryByRole('toolbar')).toBeNull()
  })

  it('confirms a bulk delete in a dialog before calling the action', async () => {
    const user = userEvent.setup()
    renderIntl(<FacilitiesManager items={ITEMS} tariffPlans={[]} />)

    await user.click(screen.getByRole('checkbox', { name: 'Select Central Garage' }))
    await user.click(within(screen.getByRole('toolbar')).getByRole('button', { name: 'Delete' }))

    const dialog = screen.getByRole('dialog', { name: 'Delete facilities' })
    expect(bulkFacilityAction).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(bulkFacilityAction).toHaveBeenCalledWith('delete', ['f1']))
    await waitFor(() => expect(refresh).toHaveBeenCalled())
  })

  it('shows a failed bulk action as an alert', async () => {
    bulkFacilityAction.mockResolvedValue({ ok: false, errorKey: 'errors.genericError' })
    const user = userEvent.setup()
    renderIntl(<FacilitiesManager items={ITEMS} tariffPlans={[]} />)

    await user.click(screen.getAllByRole('button', { name: 'Disable' })[0]!)

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong')
  })

  it('closes the delete dialog with Escape without acting', async () => {
    const user = userEvent.setup()
    renderIntl(<FacilitiesManager items={ITEMS} tariffPlans={[]} />)

    await user.click(screen.getAllByRole('button', { name: 'Delete' })[0]!)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(bulkFacilityAction).not.toHaveBeenCalled()
  })
})

describe('FacilityCardGrid', () => {
  it('renders a card per facility linking to its detail page', () => {
    renderIntl(<FacilityCardGrid items={ITEMS} role="operator_staff" />)

    expect(screen.getByRole('link', { name: 'Central Garage' })).toHaveAttribute(
      'href',
      '/dashboard/facilities/f1',
    )
    expect(screen.getAllByText('Total spots')).toHaveLength(2)
    expect(screen.queryByRole('checkbox')).toBeNull()
  })

  it('lets an operator admin select cards and publish them', async () => {
    const user = userEvent.setup()
    renderIntl(<FacilityCardGrid items={ITEMS} role="operator_admin" />)

    await user.click(screen.getByRole('checkbox', { name: 'Select Central Garage' }))
    await user.click(within(screen.getByRole('toolbar')).getByRole('button', { name: 'Publish' }))

    await waitFor(() => expect(bulkFacilityAction).toHaveBeenCalledWith('publish', ['f1']))
  })
})

describe('FacilityFilters', () => {
  it('writes the chosen filter to the url and resets pagination', async () => {
    search.current = 'skip=20&q=garage'
    const user = userEvent.setup()
    renderIntl(<FacilityFilters />)

    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by status' }), 'active')

    expect(replace).toHaveBeenCalledWith('/admin/facilities/f1?q=garage&status=active', {
      scroll: false,
    })
  })
})

describe('FacilityDetailTabs', () => {
  it('marks the active section and hides managers when not allowed', () => {
    renderIntl(<FacilityDetailTabs active="manage" />)

    const nav = screen.getByRole('navigation', { name: 'Facility sections' })
    expect(within(nav).getByRole('link', { name: 'Details' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(nav).getByRole('link', { name: 'Overview' })).toHaveAttribute(
      'href',
      '/admin/facilities/f1',
    )
    expect(within(nav).queryByRole('link', { name: 'Managers' })).toBeNull()
  })

  it('offers the managers section when allowed', () => {
    renderIntl(<FacilityDetailTabs active="overview" showManagers />)
    expect(screen.getByRole('link', { name: 'Managers' })).toHaveAttribute(
      'href',
      '/admin/facilities/f1?tab=managers',
    )
  })
})

describe('FacilityForm', () => {
  it('starts clean, goes dirty on typing and discards back', async () => {
    const user = userEvent.setup()
    renderIntl(<FacilityForm mode="edit" facility={FACILITY} />)

    expect(screen.getByText('All changes saved')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()

    await user.type(screen.getByLabelText(/^Name/), ' II')
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Discard' }))
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Central Garage')
    expect(screen.getByText('All changes saved')).toBeInTheDocument()
  })

  it('saves, then shows the saved state and a toast', async () => {
    updateFacilityAction.mockResolvedValue({ ok: true })
    const user = userEvent.setup()
    renderIntl(<FacilityForm mode="edit" facility={FACILITY} />)

    await user.type(screen.getByLabelText(/^Name/), ' II')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(updateFacilityAction).toHaveBeenCalled())
    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(screen.getByText('All changes saved')).toBeInTheDocument()
  })

  it('shows a server failure as an alert and stays dirty', async () => {
    updateFacilityAction.mockResolvedValue({ ok: false, errorKey: 'errors.genericError' })
    const user = userEvent.setup()
    renderIntl(<FacilityForm mode="edit" facility={FACILITY} />)

    await user.type(screen.getByLabelText(/^Name/), ' II')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong')
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument()
  })

  it('validates a new facility before submitting and links errors to their fields', async () => {
    const user = userEvent.setup()
    renderIntl(<FacilityForm mode="create" />)

    await user.click(screen.getByRole('button', { name: 'Create facility' }))

    expect(createFacilityAction).not.toHaveBeenCalled()
    const name = screen.getByLabelText(/^Name/)
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Name is required.')).toBeInTheDocument()
  })

  it('hides the booking sections for a catalog-only kind chosen by a platform admin', async () => {
    const user = userEvent.setup()
    renderIntl(<FacilityForm mode="edit" facility={FACILITY} isPlatformAdmin />)

    expect(screen.getByRole('heading', { name: 'Capacity & vehicles' })).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Facility kind'), 'FREE_PUBLIC')

    expect(screen.queryByRole('heading', { name: 'Capacity & vehicles' })).toBeNull()
    expect(screen.getByText(/clears its tariff assignments/)).toBeInTheDocument()
  })

  it('toggles vehicle types as pressed chips', async () => {
    const user = userEvent.setup()
    renderIntl(<FacilityForm mode="edit" facility={FACILITY} />)

    const car = screen.getByRole('button', { name: 'Car' })
    const van = screen.getByRole('button', { name: 'Van' })
    expect(car).toHaveAttribute('aria-pressed', 'true')
    await user.click(van)
    expect(van).toHaveAttribute('aria-pressed', 'true')
  })

  it('renders amenity chips grouped by category, with only vocabulary values pre-selected', () => {
    renderIntl(<FacilityForm mode="edit" facility={{ ...FACILITY, amenities: ['cctv', 'wifi'] }} />)

    for (const name of [
      'Access',
      'Security',
      'Vehicles',
      'Accessibility',
      'Payment',
      'Convenience',
    ]) {
      expect(screen.getByRole('group', { name })).toBeInTheDocument()
    }
    const security = within(screen.getByRole('group', { name: 'Security' }))
    expect(security.getAllByRole('button')).toHaveLength(3)
    expect(security.getByRole('button', { name: 'CCTV' })).toHaveAttribute('aria-pressed', 'true')
    expect(security.getByRole('button', { name: 'Well lit' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.queryByText(/wifi/i)).toBeNull()
  })

  it('toggles amenities by keyboard and submits each pick as a hidden input', async () => {
    const user = userEvent.setup()
    const { container } = renderIntl(
      <FacilityForm mode="edit" facility={{ ...FACILITY, amenities: ['cctv'] }} />,
    )
    const hidden = () =>
      Array.from(
        container.querySelectorAll<HTMLInputElement>('input[type="hidden"][name="amenities"]'),
      ).map((i) => i.value)

    expect(hidden()).toEqual(['cctv'])
    const valet = screen.getByRole('button', { name: 'Valet' })
    valet.focus()
    await user.keyboard('{Enter}')
    expect(valet).toHaveAttribute('aria-pressed', 'true')
    expect(hidden()).toEqual(['cctv', 'valet'])

    await user.click(screen.getByRole('button', { name: 'CCTV' }))
    expect(hidden()).toEqual(['valet'])
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument()
  })
})

describe('PublishFacilityToggle', () => {
  it('flips optimistically and reports a refusal in a toast', async () => {
    updateFacilityLiveAction.mockResolvedValue({ ok: false, errorKey: 'errors.forbidden' })
    const user = userEvent.setup()
    renderIntl(<PublishFacilityToggle id="f1" initialIsActive initialIsPublished />)

    const toggle = screen.getByRole('switch', { name: /^Live/ })
    expect(toggle).toBeChecked()
    await user.click(toggle)

    await waitFor(() => expect(updateFacilityLiveAction).toHaveBeenCalledWith('f1', false))
    expect(await screen.findByText('You are not allowed to set those fields.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('switch', { name: /^Live/ })).toBeChecked())
  })
})

describe('DeleteFacilityButton', () => {
  it('opens a confirmation dialog and can be cancelled', async () => {
    const user = userEvent.setup()
    renderIntl(<DeleteFacilityButton id="f1" />)

    await user.click(screen.getByRole('button', { name: 'Delete facility' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete facility' })

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(deleteFacilityAction).not.toHaveBeenCalled()
  })

  it('submits the id and stays open with an error when the action returns without redirecting', async () => {
    const user = userEvent.setup()
    renderIntl(<DeleteFacilityButton id="f1" />)

    await user.click(screen.getByRole('button', { name: 'Delete facility' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete facility' })
    await user.click(within(dialog).getByRole('button', { name: 'Delete facility' }))

    await waitFor(() => expect(deleteFacilityAction).toHaveBeenCalledTimes(1))
    expect((deleteFacilityAction.mock.calls[0]?.[0] as FormData).get('id')).toBe('f1')
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'The facility could not be deleted',
    )
  })
})

describe('ManagersPanel', () => {
  const initial: ManagersResponse = {
    resourceId: 'f1',
    operatorId: 'o1',
    managers: [
      {
        userId: 'u1',
        email: 'ann@example.com',
        displayName: 'Ann',
        memberRole: 'ADMIN',
        assignedAt: '2026-03-04T10:00:00Z',
        assignedBy: 'u1',
      },
    ],
    candidates: [
      { userId: 'u1', email: 'ann@example.com', displayName: 'Ann', memberRole: 'ADMIN' },
      { userId: 'u2', email: 'bob@example.com', displayName: 'Bob', memberRole: 'STAFF' },
    ],
  }

  it('lists managers and says who assigned them', () => {
    renderIntl(
      <ManagersPanel
        kind="facility"
        resourceId="f1"
        namespace="facilities"
        initial={initial}
        currentUserId="u1"
      />,
    )

    expect(screen.getByRole('heading', { name: 'Managers' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Member' })).toBeInTheDocument()
    expect(screen.getByText(/by you/)).toBeInTheDocument()
  })

  it('shows an empty state when nobody is assigned', () => {
    renderIntl(
      <ManagersPanel
        kind="facility"
        resourceId="f1"
        namespace="facilities"
        initial={{ ...initial, managers: [] }}
        currentUserId="u1"
      />,
    )
    expect(screen.getByText('No managers assigned')).toBeInTheDocument()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('warns before an operator admin removes their own access', async () => {
    updateFacilityManagersAction.mockResolvedValue({
      ok: true,
      data: { ...initial, managers: [] },
    })
    const user = userEvent.setup()
    renderIntl(
      <ManagersPanel
        kind="facility"
        resourceId="f1"
        namespace="facilities"
        initial={initial}
        currentUserId="u1"
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Manage access' }))
    const dialog = screen.getByRole('dialog', { name: 'Manage access' })
    await user.click(within(dialog).getByRole('checkbox', { name: /Ann/ }))
    await user.click(within(dialog).getByRole('button', { name: 'Save access' }))

    expect(updateFacilityManagersAction).not.toHaveBeenCalled()
    const confirm = await screen.findByRole('dialog', { name: 'Remove your own access?' })
    await user.click(within(confirm).getByRole('button', { name: 'Remove my access' }))

    await waitFor(() => expect(updateFacilityManagersAction).toHaveBeenCalledWith('f1', []))
  })
})
