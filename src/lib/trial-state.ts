import type { OperatorPlanUsage } from '@spark/types'

export const TRIAL_WARN_DAYS = 3

export type TrialState =
  { kind: 'none' } | { kind: 'active'; daysLeft: number; warn: boolean } | { kind: 'expired' }

/**
 * Expiry is read from `source`, not from `trial.expired`: while billing is off the calendar
 * says the trial is over but the API still honours it, and a banner telling people they are
 * blocked would be a lie.
 */
export function trialState(usage: OperatorPlanUsage | null): TrialState {
  if (!usage) return { kind: 'none' }
  if (usage.source === 'trial_expired') return { kind: 'expired' }
  if (!usage.trial || usage.trial.expired) return { kind: 'none' }
  return {
    kind: 'active',
    daysLeft: usage.trial.daysLeft,
    warn: usage.trial.daysLeft <= TRIAL_WARN_DAYS,
  }
}
