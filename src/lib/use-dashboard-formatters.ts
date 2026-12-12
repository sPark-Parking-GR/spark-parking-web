import { useLocale } from 'next-intl'
import { createDashboardFormatters } from './dashboard-format'
import type { DashboardFormatters } from './dashboard-format'

/** The portal's date, number and money formatters for the active locale (client or server component). */
export function useDashboardFormatters(): DashboardFormatters {
  return createDashboardFormatters(useLocale())
}
