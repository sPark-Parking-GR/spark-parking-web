import type { BadgeVariant } from '@spark/ui'
import type { DashboardFormatters } from './dashboard-format'
import type { MobileUserStatus } from './mobile-user-schema'

export const MOBILE_STATUS_BADGE_VARIANT: Record<MobileUserStatus, BadgeVariant> = {
  ACTIVE: 'ok',
  DEACTIVATED: 'neutral',
  SUSPENDED: 'warn',
  DELETED: 'bad',
}

const MOBILE_DATE: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
}

export function formatMobileDate(iso: string, format: DashboardFormatters): string {
  return Number.isNaN(new Date(iso).getTime()) ? iso : format.dateTime(iso, MOBILE_DATE)
}
