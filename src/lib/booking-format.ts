import type { BookingStatus } from './booking-api'
import type { DashboardFormatters } from './dashboard-format'

export const STATUS_BADGE: Record<BookingStatus, { labelKey: string }> = {
  PENDING_PAYMENT: { labelKey: 'status.pendingPayment' },
  CONFIRMED: { labelKey: 'status.confirmed' },
  CHECKED_IN: { labelKey: 'status.checkedIn' },
  CHECKED_OUT: { labelKey: 'status.checkedOut' },
  CANCELLED: { labelKey: 'status.cancelled' },
  EXPIRED: { labelKey: 'status.expired' },
  REFUND_PENDING: { labelKey: 'status.refundPending' },
  REFUNDED: { labelKey: 'status.refunded' },
}

export const BOOKING_STATUS_FILTERS: { labelKey: string; value?: BookingStatus }[] = [
  { labelKey: 'filters.all' },
  { labelKey: 'filters.pendingPayment', value: 'PENDING_PAYMENT' },
  { labelKey: 'filters.confirmed', value: 'CONFIRMED' },
  { labelKey: 'filters.checkedIn', value: 'CHECKED_IN' },
  { labelKey: 'filters.checkedOut', value: 'CHECKED_OUT' },
  { labelKey: 'filters.cancelled', value: 'CANCELLED' },
  { labelKey: 'filters.expired', value: 'EXPIRED' },
  { labelKey: 'filters.refundPending', value: 'REFUND_PENDING' },
  { labelKey: 'filters.refunded', value: 'REFUNDED' },
]

export function parseBookingStatus(value: string | undefined): BookingStatus | undefined {
  return BOOKING_STATUS_FILTERS.find((f) => f.value === value)?.value
}

const BOOKING_DATE: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
}

export function formatBookingDate(iso: string, format: DashboardFormatters): string {
  return format.dateTime(iso, BOOKING_DATE)
}

export function titleCase(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase()
}

export function shortId(id: string): string {
  return id.slice(0, 10)
}
