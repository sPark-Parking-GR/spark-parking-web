import { getLocale } from 'next-intl/server'
import { createDashboardFormatters } from './dashboard-format'
import type { DashboardFormatters } from './dashboard-format'

/** The portal's date, number and money formatters for the active locale (async server code). */
export async function getDashboardFormatters(): Promise<DashboardFormatters> {
  return createDashboardFormatters(await getLocale())
}
