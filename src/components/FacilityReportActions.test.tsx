// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, describe, expect, it, vi } from 'vitest'
import en from '../../messages/en.json'

const refresh = vi.hoisted(() => vi.fn())
const replace = vi.hoisted(() => vi.fn())
const setFacilityReportStatusAction = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, replace }),
  usePathname: () => '/admin/reports',
  useSearchParams: () => new URLSearchParams('skip=20'),
}))
vi.mock('@/lib/facility-report-actions', () => ({ setFacilityReportStatusAction }))

import { FacilityReportActions } from './FacilityReportActions'
import { FacilityReportFilters } from './FacilityReportFilters'

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

function renderWithIntl(ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      {ui}
    </NextIntlClientProvider>,
  )
}

describe('FacilityReportActions', () => {
  it('offers both outcomes for an open report', () => {
    renderWithIntl(<FacilityReportActions id="r1" status="OPEN" />)
    expect(screen.getByRole('button', { name: 'Mark reviewed' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeInTheDocument()
  })

  it('offers only the other outcome once a report is closed out', () => {
    renderWithIntl(<FacilityReportActions id="r1" status="DISMISSED" />)
    expect(screen.queryByRole('button', { name: 'Dismiss' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mark reviewed' })).toBeInTheDocument()
  })

  it('sends the chosen status and refreshes the list', async () => {
    setFacilityReportStatusAction.mockResolvedValue({ ok: true })
    renderWithIntl(<FacilityReportActions id="r1" status="OPEN" />)
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    await waitFor(() => expect(refresh).toHaveBeenCalled())
    expect(setFacilityReportStatusAction).toHaveBeenCalledWith('r1', 'DISMISSED')
  })

  it('shows the error and does not refresh when the action fails', async () => {
    setFacilityReportStatusAction.mockResolvedValue({ ok: false, errorKey: 'errors.notFound' })
    renderWithIntl(<FacilityReportActions id="r1" status="OPEN" />)
    await userEvent.click(screen.getByRole('button', { name: 'Mark reviewed' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('This report no longer exists.')
    expect(refresh).not.toHaveBeenCalled()
  })
})

describe('FacilityReportFilters', () => {
  it('defaults to open and drops the param and paging when open is chosen again', async () => {
    renderWithIntl(<FacilityReportFilters />)
    const select = screen.getByRole('combobox', { name: 'Filter by status' })
    expect(select).toHaveValue('OPEN')
    await userEvent.selectOptions(select, 'ALL')
    expect(replace).toHaveBeenCalledWith('/admin/reports?status=ALL', { scroll: false })
    await userEvent.selectOptions(select, 'OPEN')
    expect(replace).toHaveBeenLastCalledWith('/admin/reports', { scroll: false })
  })
})
