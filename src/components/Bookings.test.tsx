// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import en from '../../messages/en.json'

const replace = vi.hoisted(() => vi.fn())
const checkInAction = vi.hoisted(() => vi.fn())
const checkOutAction = vi.hoisted(() => vi.fn())
const cancelBookingAction = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => '/admin/bookings',
  useSearchParams: () => new URLSearchParams('status=CONFIRMED&skip=20'),
}))

vi.mock('@/lib/booking-actions', () => ({ checkInAction, checkOutAction, cancelBookingAction }))

import { BookingActionButton } from './BookingActionButton'
import { BookingFacilityFilter } from './BookingFacilityFilter'
import { BookingStatusBadge } from './BookingStatusBadge'
import { CancelBookingButton } from './CancelBookingButton'
import { ManualCodeForm } from './ManualCodeForm'
import { ScanResultPanel } from './ScanResultPanel'
import type { BookingStatus } from '@/lib/booking-api'

function renderIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      {ui}
    </NextIntlClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  replace.mockReset()
  checkInAction.mockReset()
  checkOutAction.mockReset()
  cancelBookingAction.mockReset()
})

describe('BookingStatusBadge', () => {
  const cases: [BookingStatus, string][] = [
    ['CHECKED_IN', 'pt-t-good'],
    ['CONFIRMED', 'pt-t-blue'],
    ['CHECKED_OUT', 'pt-t-neutral'],
    ['REFUNDED', 'pt-t-neutral'],
    ['CANCELLED', 'pt-t-bad'],
    ['EXPIRED', 'pt-t-bad'],
    ['PENDING_PAYMENT', 'pt-t-warn'],
    ['REFUND_PENDING', 'pt-t-warn'],
  ]

  it.each(cases)('maps %s to the %s pill tone', (status, toneClass) => {
    render(<BookingStatusBadge status={status} label="Label" />)
    expect(screen.getByText('Label')).toHaveClass('pt-pill', toneClass)
  })

  it('pulses a dot for a live check-in', () => {
    const { container } = render(<BookingStatusBadge status="CHECKED_IN" label="Checked in" />)
    expect(container.querySelector('.pt-pill__dot--pulse')).not.toBeNull()
  })
})

describe('BookingFacilityFilter', () => {
  it('sets facilityId and drops skip', async () => {
    const user = userEvent.setup()
    renderIntl(
      <BookingFacilityFilter
        facilities={[{ id: 'f1', name: 'Central', operatorName: 'Park Co' }]}
      />,
    )
    await user.selectOptions(screen.getByRole('combobox', { name: 'Facility' }), 'f1')
    expect(replace).toHaveBeenCalledWith('/admin/bookings?status=CONFIRMED&facilityId=f1', {
      scroll: false,
    })
    expect(screen.getByRole('option', { name: 'Central · Park Co' })).toBeInTheDocument()
  })
})

describe('BookingActionButton', () => {
  it('submits the check-in action', async () => {
    checkInAction.mockResolvedValue({ ok: true })
    const user = userEvent.setup()
    renderIntl(<BookingActionButton id="b1" kind="check-in" />)
    await user.click(screen.getByRole('button', { name: 'Check in' }))
    await waitFor(() => expect(checkInAction).toHaveBeenCalled())
  })

  it('announces a failure', async () => {
    checkOutAction.mockResolvedValue({ ok: false, errorKey: 'invalidState' })
    const user = userEvent.setup()
    renderIntl(<BookingActionButton id="b1" kind="check-out" />)
    await user.click(screen.getByRole('button', { name: 'Check out' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Booking is no longer in a state that allows this action.',
    )
  })
})

describe('CancelBookingButton', () => {
  it('opens a dialog, closes on Escape and shows errors from the action', async () => {
    cancelBookingAction.mockResolvedValue({ ok: false, errorKey: 'refundFailed' })
    const user = userEvent.setup()
    renderIntl(<CancelBookingButton id="b1" />)

    await user.click(screen.getByRole('button', { name: 'Cancel booking' }))
    const dialog = screen.getByRole('dialog', { name: 'Cancel this booking?' })
    expect(dialog).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Cancel booking' }))
    await user.click(
      screen.getAllByRole('button', { name: 'Cancel booking' }).find((b) => b.closest('form'))!,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('The refund could not be completed')
  })
})

describe('ManualCodeForm', () => {
  it('rejects a malformed code with an accessible error and submits nothing', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    renderIntl(<ManualCodeForm pending={false} onSubmit={onSubmit} />)

    const input = screen.getByLabelText('Access code')
    const submit = screen.getByRole('button', { name: 'Check' })
    expect(submit).toBeDisabled()

    await user.type(input, 'nope')
    await user.click(submit)
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid access code.')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('disables the form while a check is pending', () => {
    renderIntl(<ManualCodeForm pending onSubmit={vi.fn()} />)
    expect(screen.getByLabelText('Access code')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Checking…' })).toHaveAttribute('aria-busy', 'true')
  })
})

describe('ScanResultPanel', () => {
  it('shows an idle state, then a pending state', () => {
    const { rerender } = renderIntl(<ScanResultPanel result={null} pending={false} />)
    expect(screen.getByRole('status')).toHaveTextContent('Ready to scan')
    rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        <ScanResultPanel result={null} pending />
      </NextIntlClientProvider>,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Checking…')
  })

  it('announces an error assertively', () => {
    renderIntl(<ScanResultPanel result={{ ok: false, errorKey: 'notFound' }} pending={false} />)
    const live = screen.getByRole('status')
    expect(live).toHaveAttribute('aria-live', 'assertive')
    expect(live).toHaveTextContent('No booking matches this code')
  })

  it('lists the booking after a successful check-in', () => {
    renderIntl(
      <ScanResultPanel
        pending={false}
        result={
          {
            ok: true,
            result: {
              verdict: 'valid',
              checkIn: 'performed',
              booking: {
                id: 'b1',
                accessCode: 'ABC123',
                vehiclePlate: 'IKA1234',
                vehicleType: 'CAR',
                startsAt: '2026-01-01T10:00:00Z',
                endsAt: '2026-01-01T12:00:00Z',
                facility: { name: 'Central Park' },
              },
            },
          } as never
        }
      />,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Checked in')
    expect(screen.getByText('Central Park')).toBeInTheDocument()
    expect(screen.getByText('IKA1234')).toHaveClass('pt-plate')
  })
})
