/**
 * The operator's own business record and the first-run setup built on it. Shapes only, like
 * the rest of this package; the API validates the writes.
 */

/** Mirrors the Prisma enum OperatorStatus; renamed here so the two never shadow each other. */
export type OperatorVerificationStatus = 'PENDING' | 'VERIFIED' | 'SUSPENDED'

export interface OperatorProfile {
  name: string
  legalName: string | null
  taxId: string | null
  phone: string | null
  website: string | null
  billingAddress: string | null
}

/**
 * Each step is derived from data, never stored, so the wizard and the dashboard can never
 * disagree with what the operator has actually set up. `business` needs the legal name, tax
 * id and phone; `facility` and `tariff` need one live one each.
 */
export interface OperatorOnboardingSteps {
  business: boolean
  facility: boolean
  tariff: boolean
}

export interface OperatorOnboardingView {
  operatorId: string
  operatorStatus: OperatorVerificationStatus
  profile: OperatorProfile
  steps: OperatorOnboardingSteps
  /** The operator's oldest live facility, for the wizard to resume editing it. */
  facilityId: string | null
  /** ISO 8601; null until the operator finishes or skips the wizard. */
  completedAt: string | null
}
