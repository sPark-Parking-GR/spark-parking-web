/**
 * What an operator plan grants, and what the API reports about the plan an operator is on.
 *
 * Shapes only. The zod schemas that PARSE these blobs stay in `apps/api` — this package
 * carries no runtime dependency, and validation belongs on the server that owns the write
 * boundary anyway. The two are kept honest by the API declaring its zod shape in terms of
 * `Entitlements`, so a field added on one side fails to compile on the other.
 */

/**
 * A closed set, not free-form strings. A feature flag that only ever exists as a typo in
 * one plan's JSON is indistinguishable from a feature nobody bought, and the failure is
 * silent in the direction that matters: the customer paid and the check returns false.
 *
 * Every member is wired to a real gate, except the two marked as listed ahead of theirs. A
 * flag with no enforcement behind it sells nothing and reads, to everyone downstream, exactly
 * like one that does, so no plan grants those two until their gates exist.
 */
export const SUBSCRIPTION_FEATURES = [
  /** Unlocks period-over-period comparison on the reporting surface. */
  'analytics.advanced',
  /** Marks the tenant for priority support routing. */
  'support.priority',
  /**
   * Unlocks the team surface: inviting staff, and setting what each of them may do.
   *
   * Separate from maxStaffSeats because they answer different questions. The feature is
   * whether the operator bought team management at all; the seat count is how many people
   * it covers. Collapsing them into "seats > 0" would make a plan that sells the capability
   * with no seats yet unexpressible, and would put the reason for a refusal — unbought
   * versus outgrown — beyond the API's ability to say.
   */
  'team.management',
  /**
   * Unlocks the full ratings surface for an operator: every review with filters, the star
   * distribution, per-amenity averages, trend, area benchmark and owner replies.
   *
   * Listed ahead of its gate, which lands with facility ratings: a plan can only be edited to
   * grant a feature this list already knows, and a running API rejects a plan blob naming one
   * it does not, so the name has to ship one release before any plan carries it.
   */
  'ratings.insights',
  /**
   * Unlocks the advanced business-insights views: long daily series, the funnel, the area
   * benchmark and busiest hours. Listed ahead of its gate for the same reason as
   * `ratings.insights`; the gate lands with business insights.
   */
  'insights.advanced',
] as const

export type SubscriptionFeature = (typeof SUBSCRIPTION_FEATURES)[number]

/** Mirrors the Prisma enums of the same names; string unions so this package stays typeless. */
export type SubscriptionStatus = 'TRIALING' | 'ACTIVE' | 'PAST_DUE' | 'CANCELLED'
export type BillingInterval = 'MONTHLY' | 'YEARLY'
export type SubscriptionLifecycleStatus = 'ACTIVE' | 'ARCHIVED' | 'TOMBSTONED' | 'PURGED'

/**
 * `null` is unlimited; `0` is a real limit that permits nothing. They are deliberately
 * distinguishable, because "we did not cap this" and "this plan grants none of these" are
 * different products and collapsing them would make one unexpressible.
 *
 * A type alias rather than an interface: this shape is written straight into a Prisma `Json`
 * column, and only an alias carries the implicit index signature that assignment needs.
 */
export type Entitlements = {
  maxFacilities: number | null
  maxTariffPlans: number | null
  maxStaffSeats: number | null
  features: SubscriptionFeature[]
  /** The platform's take on a booking, in basis points of the stay total. */
  commissionBps: number
}

/**
 * A negotiated deviation states only the keys that differ, so "Starter, but four
 * facilities" does not require a bespoke plan in the public catalog. Partial rather than a
 * full second entitlement set on purpose: an override that restated every key would freeze
 * the plan's other terms at the moment the deal was struck and silently opt the tenant out
 * of later catalog corrections.
 */
export type EntitlementOverride = Partial<Entitlements>

/**
 * Where the entitlements in force came from, so a surface can explain them.
 *
 * `trial_expired` is a TRIALING subscription past its end while billing is switched on: the
 * entitlements it carries grant nothing new (every limit 0, no features) until a plan is
 * chosen. Nothing already created is removed or unpublished.
 */
export type EntitlementSource =
  'exempt' | 'subscription' | 'subscription+override' | 'default' | 'trial_expired'

/**
 * The operator's trial, when the live subscription is one. `expired` is the calendar fact;
 * whether it is enforced is what `EntitlementSource` says (`trial_expired`), because expiry
 * is not enforced while billing is switched off and there is no way to pay.
 */
export interface OperatorTrialStatus {
  /** ISO 8601. */
  endsAt: string
  /** Whole days left, rounded up; 0 once it has ended. */
  daysLeft: number
  expired: boolean
}

/**
 * The plan-usage answer every operator member may read, billing switched on or off, so the
 * dashboard's create buttons can say up front what the API would refuse.
 */
export interface OperatorPlanUsage {
  operatorId: string
  planCode: string | null
  planName: string | null
  status: SubscriptionStatus | null
  source: EntitlementSource
  entitlements: Entitlements
  usage: OperatorUsage
  trial: OperatorTrialStatus | null
}

export interface OperatorUsage {
  facilities: number
  tariffPlans: number
  staffSeats: number
}

export interface EffectiveEntitlements {
  operatorId: string
  entitlements: Entitlements
  source: EntitlementSource
  planCode: string | null
  planName: string | null
  subscriptionId: string | null
  status: SubscriptionStatus | null
}

export interface PlanView {
  id: string
  code: string
  name: string
  description: string | null
  priceCents: number
  currency: string
  interval: BillingInterval
  entitlements: Entitlements
  isPublic: boolean
  sortOrder: number
  /** Length of the trial this plan grants a new operator; only the `trial` plan uses it. */
  trialDays: number | null
  lifecycleStatus: SubscriptionLifecycleStatus
  subscribers: number
}

export interface OperatorSubscriptionView extends EffectiveEntitlements {
  usage: OperatorUsage
  planId: string | null
  currentPeriodStart: Date | null
  currentPeriodEnd: Date | null
  trialEndsAt: Date | null
  cancelAtPeriodEnd: boolean
  providerSubscriptionId: string | null
  entitlementOverride: EntitlementOverride | null
}

/**
 * The single fact a support-routing integration needs about an operator. Deliberately not a
 * support system: it says which queue the tenant belongs in and nothing else.
 */
export interface OperatorSupportTier {
  operatorId: string
  priority: boolean
}
