import { z } from 'zod'

export const ADMIN_ANALYTICS_TABS = [
  'overview',
  'users',
  'facilities',
  'engagement',
  'subscriptions',
  'search',
  'revenue',
] as const

export type AdminAnalyticsTab = (typeof ADMIN_ANALYTICS_TABS)[number]

export const DEFAULT_ADMIN_ANALYTICS_TAB: AdminAnalyticsTab = 'overview'

export function parseAdminAnalyticsTab(value: string | undefined): AdminAnalyticsTab {
  return (ADMIN_ANALYTICS_TABS as readonly string[]).includes(value ?? '')
    ? (value as AdminAnalyticsTab)
    : DEFAULT_ADMIN_ANALYTICS_TAB
}

export const ENGAGEMENT_KINDS = ['BUSINESS', 'FREE_PUBLIC', 'RESTRICTED', 'UNKNOWN'] as const

export type EngagementKind = (typeof ENGAGEMENT_KINDS)[number]

export const engagementKindSchema = z.enum(ENGAGEMENT_KINDS)

export function parseEngagementKind(value: string | undefined): EngagementKind | undefined {
  const parsed = engagementKindSchema.safeParse(value)
  return parsed.success ? parsed.data : undefined
}

export const adminAnalyticsRangeSchema = z.object({
  from: z.string().datetime(),
  to: z.string().datetime(),
})

export type AdminAnalyticsRange = z.infer<typeof adminAnalyticsRangeSchema>
