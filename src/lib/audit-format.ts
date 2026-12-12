import {
  AUDIT_ACTION_ALIASES,
  AUDIT_ACTIONS as WRITTEN_AUDIT_ACTIONS,
  LEGACY_AUDIT_ACTIONS,
  type AuditAction,
  type LegacyAuditAction,
} from '@spark/types'
import type { DashboardFormatters } from './dashboard-format'

type Translator = (key: string, values?: Record<string, string | number>) => string

export function formatRelativeTime(
  iso: string,
  t: Translator,
  format: DashboardFormatters,
): string {
  const date = new Date(iso)
  const minutes = Math.floor((Date.now() - date.getTime()) / 60_000)

  if (minutes < 1) return t('time.justNow')
  if (minutes < 60) return t('time.minutesAgo', { count: minutes })

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('time.hoursAgo', { count: hours })

  const days = Math.floor(hours / 24)
  if (days === 1) return t('time.yesterday')
  if (days < 7) return t('time.daysAgo', { count: days })

  return format.dateTime(date, { day: 'numeric', month: 'short', year: 'numeric' })
}

export type AuditTone = 'primary' | 'success' | 'warning' | 'danger'

/**
 * Every audit action the API writes, with the tone it renders in.
 *
 * Typed as a TOTAL record over the shared AUDIT_ACTIONS and LEGACY_AUDIT_ACTIONS lists, so an
 * action the API starts writing without a label here fails to compile rather than rendering
 * raw and dropping out of the filter.
 *
 * Exhaustive on purpose, and one table rather than two. What this replaced was a partial
 * label map beside a regex over the action string, and each half failed in its own way:
 * an action nobody remembered to add fell through to humanize() and rendered in a visibly
 * different voice from its neighbours, while the regex matched substrings — `unassigned`
 * contains `assigned`, `unpublish` contains `publish`, `purge_requested` contains `purge`
 * — so a row's tone depended on the order of the clauses rather than on what it meant.
 *
 * The LEGACY_AUDIT_ACTIONS entries name actions the API no longer writes. They stay because
 * the audit log is a historical record: rows written before those actions were renamed
 * still have to render, and retiring a label silently orphans the past.
 */
const ACTION_META: Record<AuditAction | LegacyAuditAction, { key: string; tone: AuditTone }> = {
  'account.deleted': { key: 'accountDeleted', tone: 'danger' },

  // Four rows, not two, because the request and the completion are separated by an email
  // round-trip that may never come back — a request with no completion beside it is the
  // shape an abandoned or intercepted attempt takes. `reset` and `change` stay distinct
  // for the same reason: the change flow proved the current password first, and a log that
  // folded them together would lose the only record that it did.
  'password.reset_requested': { key: 'passwordResetRequested', tone: 'primary' },
  'password.reset_completed': { key: 'passwordResetCompleted', tone: 'warning' },
  'password.change_requested': { key: 'passwordChangeRequested', tone: 'primary' },
  'password.changed': { key: 'passwordChanged', tone: 'warning' },

  'auth.signed_in': { key: 'authSignedIn', tone: 'primary' },
  'auth.sign_in_failed': { key: 'authSignInFailed', tone: 'danger' },
  'auth.signed_out': { key: 'authSignedOut', tone: 'primary' },
  'auth.mfa_enrolled': { key: 'authMfaEnrolled', tone: 'success' },
  'auth.mfa_disabled': { key: 'authMfaDisabled', tone: 'danger' },
  'auth.mfa_challenge_issued': { key: 'authMfaChallengeIssued', tone: 'primary' },
  'auth.mfa_challenge_failed': { key: 'authMfaChallengeFailed', tone: 'danger' },
  'auth.mfa_recovery_used': { key: 'authMfaRecoveryUsed', tone: 'warning' },
  'auth.mfa_recovery_regenerated': { key: 'authMfaRecoveryRegenerated', tone: 'warning' },
  'auth.mfa_reset': { key: 'authMfaReset', tone: 'danger' },

  'booking.created': { key: 'bookingCreated', tone: 'success' },
  'booking.confirmed': { key: 'bookingConfirmed', tone: 'success' },
  'booking.cancelled': { key: 'bookingCancelled', tone: 'danger' },
  'booking.refunded': { key: 'bookingRefunded', tone: 'warning' },
  'booking.refund_requested': { key: 'bookingRefundRequested', tone: 'warning' },
  'booking.refund_failed': { key: 'bookingRefundFailed', tone: 'danger' },
  'booking.checked_in': { key: 'bookingCheckedIn', tone: 'primary' },
  'booking.checked_out': { key: 'bookingCheckedOut', tone: 'primary' },
  'booking.payment_failed': { key: 'bookingPaymentFailed', tone: 'danger' },
  'booking.retention_purged': { key: 'bookingRetentionPurged', tone: 'warning' },

  'payment.succeeded_after_final_state': {
    key: 'paymentSucceededAfterFinalState',
    tone: 'warning',
  },
  'payment.succeeded_after_expiry': { key: 'paymentSucceededAfterExpiry', tone: 'warning' },
  'payment.refunded_externally': { key: 'paymentRefundedExternally', tone: 'warning' },

  'wallet_entry.retention_purged': { key: 'walletEntryRetentionPurged', tone: 'warning' },

  'facility.created': { key: 'facilityCreated', tone: 'success' },
  'facility.updated': { key: 'facilityUpdated', tone: 'warning' },
  'facility.archived': { key: 'facilityArchived', tone: 'danger' },
  'facility.restored': { key: 'facilityRestored', tone: 'success' },
  'facility.tombstoned': { key: 'facilityTombstoned', tone: 'danger' },
  'facility.purged': { key: 'facilityPurged', tone: 'danger' },
  'facility.managers_changed': { key: 'facilityManagersChanged', tone: 'warning' },
  'facility.tariff_assigned': { key: 'facilityTariffAssigned', tone: 'success' },
  'facility.tariff_unassigned': { key: 'facilityTariffUnassigned', tone: 'danger' },
  'facility.deactivated': { key: 'facilityDeactivated', tone: 'danger' },

  'facility.bulk.enable': { key: 'facilityBulkEnable', tone: 'success' },
  'facility.bulk.disable': { key: 'facilityBulkDisable', tone: 'danger' },
  'facility.bulk.deploy': { key: 'facilityBulkDeploy', tone: 'success' },
  'facility.bulk.delete': { key: 'facilityBulkDelete', tone: 'danger' },
  'facility.bulk.publish': { key: 'facilityBulkPublish', tone: 'success' },
  'facility.bulk.unpublish': { key: 'facilityBulkUnpublish', tone: 'danger' },
  'facility.bulk.assignTariff': { key: 'facilityBulkAssignTariff', tone: 'success' },

  'facility_report.status_changed': { key: 'facilityReportStatusChanged', tone: 'warning' },

  'review.hidden': { key: 'reviewHidden', tone: 'danger' },
  'review.restored': { key: 'reviewRestored', tone: 'success' },
  'review.replied': { key: 'reviewReplied', tone: 'success' },
  'review.reply_deleted': { key: 'reviewReplyDeleted', tone: 'danger' },
  'review.burst_detected': { key: 'reviewBurstDetected', tone: 'warning' },

  'tariff_plan.created': { key: 'tariffPlanCreated', tone: 'success' },
  'tariff_plan.updated': { key: 'tariffPlanUpdated', tone: 'warning' },
  'tariff_plan.archived': { key: 'tariffPlanArchived', tone: 'danger' },
  'tariff_plan.restored': { key: 'tariffPlanRestored', tone: 'success' },
  'tariff_plan.tombstoned': { key: 'tariffPlanTombstoned', tone: 'danger' },
  'tariff_plan.purged': { key: 'tariffPlanPurged', tone: 'danger' },
  'tariff_plan.managers_changed': { key: 'tariffPlanManagersChanged', tone: 'warning' },
  'tariff_plan.deleted': { key: 'tariffPlanDeleted', tone: 'danger' },
  'tariff_plan.deactivated': { key: 'tariffPlanDeactivated', tone: 'danger' },

  'operator.self_registered': { key: 'operatorSelfRegistered', tone: 'primary' },
  'operator.verified': { key: 'operatorVerified', tone: 'success' },
  'operator.archived': { key: 'operatorArchived', tone: 'danger' },
  'operator.restored': { key: 'operatorRestored', tone: 'success' },
  'operator.tombstoned': { key: 'operatorTombstoned', tone: 'danger' },
  'operator.purged': { key: 'operatorPurged', tone: 'danger' },
  'operator.suspended': { key: 'operatorSuspended', tone: 'danger' },
  'operator.reactivated': { key: 'operatorReactivated', tone: 'success' },
  'operator.profile_updated': { key: 'operatorProfileUpdated', tone: 'primary' },
  'operator.tax_id_claimed': { key: 'operatorTaxIdClaimed', tone: 'warning' },
  'operator.onboarding_completed': { key: 'operatorOnboardingCompleted', tone: 'success' },

  'operator_member.removed': { key: 'operatorMemberRemoved', tone: 'danger' },
  'operator_member.role_changed': { key: 'operatorMemberRoleChanged', tone: 'warning' },
  'operator_member.scopes_changed': { key: 'operatorMemberScopesChanged', tone: 'warning' },

  'operator_subscription.assigned': { key: 'operatorSubscriptionAssigned', tone: 'success' },
  'operator_subscription.override_set': {
    key: 'operatorSubscriptionOverrideSet',
    tone: 'warning',
  },
  'operator_subscription.upgrade_requested': {
    key: 'operatorSubscriptionUpgradeRequested',
    tone: 'primary',
  },
  'operator_subscription.quota_threshold_warned': {
    key: 'operatorSubscriptionQuotaThresholdWarned',
    tone: 'warning',
  },
  'operator_subscription.trial_started': {
    key: 'operatorSubscriptionTrialStarted',
    tone: 'primary',
  },
  'operator_subscription.trial_reminder_sent': {
    key: 'operatorSubscriptionTrialReminderSent',
    tone: 'warning',
  },
  'operator_subscription.billing_event_processed': {
    key: 'operatorSubscriptionBillingEventProcessed',
    tone: 'primary',
  },
  'operator_subscription.provider_subscription_cancelled': {
    key: 'operatorSubscriptionProviderSubscriptionCancelled',
    tone: 'warning',
  },
  'operator_subscription.provider_cancel_failed': {
    key: 'operatorSubscriptionProviderCancelFailed',
    tone: 'danger',
  },

  'subscription_plan.created': { key: 'subscriptionPlanCreated', tone: 'success' },
  'subscription_plan.updated': { key: 'subscriptionPlanUpdated', tone: 'warning' },
  'subscription_plan.archived': { key: 'subscriptionPlanArchived', tone: 'danger' },

  'driver_subscription.assigned': { key: 'driverSubscriptionAssigned', tone: 'success' },
  'driver_subscription.override_set': {
    key: 'driverSubscriptionOverrideSet',
    tone: 'warning',
  },

  'driver_subscription.billing_event_processed': {
    key: 'driverSubscriptionBillingEventProcessed',
    tone: 'primary',
  },
  'driver_subscription.savings_summary_sent': {
    key: 'driverSubscriptionSavingsSummarySent',
    tone: 'primary',
  },
  'driver_subscription.provider_subscription_cancelled': {
    key: 'driverSubscriptionProviderSubscriptionCancelled',
    tone: 'warning',
  },
  'driver_subscription.provider_cancel_failed': {
    key: 'driverSubscriptionProviderCancelFailed',
    tone: 'danger',
  },
  'driver_subscription.retention_purged': {
    key: 'driverSubscriptionRetentionPurged',
    tone: 'warning',
  },

  'driver_subscription_plan.created': { key: 'driverSubscriptionPlanCreated', tone: 'success' },
  'driver_subscription_plan.updated': { key: 'driverSubscriptionPlanUpdated', tone: 'warning' },
  'driver_subscription_plan.archived': { key: 'driverSubscriptionPlanArchived', tone: 'danger' },

  'user.archived': { key: 'userArchived', tone: 'danger' },
  'user.restored': { key: 'userRestored', tone: 'success' },
  'user.tombstoned': { key: 'userTombstoned', tone: 'danger' },
  'user.purged': { key: 'userPurged', tone: 'danger' },
  'user.purge_anonymised': { key: 'userPurgeAnonymised', tone: 'danger' },
  'user.role_changed': { key: 'userRoleChanged', tone: 'warning' },
  'user.demotion_requested': { key: 'userDemotionRequested', tone: 'warning' },
  'user.demotion_rejected': { key: 'userDemotionRejected', tone: 'primary' },
  'user.demoted': { key: 'userDemoted', tone: 'danger' },
  'user.sessions_revoked': { key: 'userSessionsRevoked', tone: 'warning' },

  'invite.created': { key: 'inviteCreated', tone: 'success' },
  'invite.accepted': { key: 'inviteAccepted', tone: 'success' },
  'invite.resent': { key: 'inviteResent', tone: 'primary' },
  'invite.revoked': { key: 'inviteRevoked', tone: 'danger' },
  'invite.superseded': { key: 'inviteSuperseded', tone: 'primary' },

  'admin_invite.created': { key: 'adminInviteCreated', tone: 'success' },
  'admin_invite.resent': { key: 'adminInviteResent', tone: 'primary' },
  'admin_invite.revoked': { key: 'adminInviteRevoked', tone: 'danger' },
  'admin_invite.accepted': { key: 'adminInviteAccepted', tone: 'success' },
  'admin_invite.superseded': { key: 'adminInviteSuperseded', tone: 'primary' },

  'lifecycle.purge_requested': { key: 'lifecyclePurgeRequested', tone: 'warning' },
  'lifecycle.purge_approved': { key: 'lifecyclePurgeApproved', tone: 'danger' },
  'lifecycle.purge_rejected': { key: 'lifecyclePurgeRejected', tone: 'primary' },
  'lifecycle.purged': { key: 'lifecyclePurged', tone: 'danger' },

  'mobile_auth.signed_up': { key: 'mobileAuthSignedUp', tone: 'success' },
  'mobile_auth.reactivated': { key: 'mobileAuthReactivated', tone: 'success' },
  'mobile_auth.identity_linked': { key: 'mobileAuthIdentityLinked', tone: 'primary' },
  'mobile_auth.credentials_superseded': {
    key: 'mobileAuthCredentialsSuperseded',
    tone: 'warning',
  },
  'mobile_auth.email_verified': { key: 'mobileAuthEmailVerified', tone: 'success' },
  'mobile_auth.deactivated': { key: 'mobileAuthDeactivated', tone: 'danger' },
  'mobile_auth.account_deleted': { key: 'mobileAuthAccountDeleted', tone: 'danger' },
  'mobile_auth.unverified_account_expired': {
    key: 'mobileAuthUnverifiedAccountExpired',
    tone: 'warning',
  },

  'mobile_password.reset_requested': { key: 'mobilePasswordResetRequested', tone: 'primary' },
  'mobile_password.reset_completed': { key: 'mobilePasswordResetCompleted', tone: 'warning' },
  'mobile_password.change_requested': { key: 'mobilePasswordChangeRequested', tone: 'primary' },
  'mobile_password.changed': { key: 'mobilePasswordChanged', tone: 'warning' },

  'mobile_user.suspended': { key: 'mobileUserSuspended', tone: 'danger' },
  'mobile_user.reactivated': { key: 'mobileUserReactivated', tone: 'success' },
  'mobile_user.sessions_revoked': { key: 'mobileUserSessionsRevoked', tone: 'warning' },
  'mobile_user.erased': { key: 'mobileUserErased', tone: 'danger' },
  'mobile_user.retention_purged': { key: 'mobileUserRetentionPurged', tone: 'danger' },

  'system_flag.updated': { key: 'systemFlagUpdated', tone: 'warning' },
  'system_flag.update': { key: 'systemFlagUpdated', tone: 'warning' },
  'ingestion.backlog.updated': { key: 'ingestionBacklogUpdated', tone: 'warning' },
  'ingestion.backlog.update': { key: 'ingestionBacklogUpdated', tone: 'warning' },

  'audit.exported': { key: 'auditExported', tone: 'warning' },
  'audit.payload_viewed': { key: 'auditPayloadViewed', tone: 'primary' },
  'audit.operator_exported': { key: 'auditOperatorExported', tone: 'warning' },
}

function humanize(action: string): string {
  return action.replace(/[._]/g, ' ')
}

const ALIASED_LEGACY = new Set<string>(Object.values(AUDIT_ACTION_ALIASES).flat())

/**
 * Every action the filter dropdown offers: all current ones, plus legacy ones no current
 * action stands in for. An aliased legacy name is left out because filtering on its
 * successor already matches its rows (the API expands the alias), and two identical labels
 * in one dropdown would be a guess.
 */
export const AUDIT_ACTIONS: string[] = [
  ...WRITTEN_AUDIT_ACTIONS,
  ...LEGACY_AUDIT_ACTIONS.filter((action) => !ALIASED_LEGACY.has(action)),
]

function metaFor(action: string): { key: string; tone: AuditTone } | undefined {
  return Object.hasOwn(ACTION_META, action)
    ? ACTION_META[action as AuditAction | LegacyAuditAction]
    : undefined
}

export function actionLabel(t: Translator, action: string): string {
  const meta = metaFor(action)
  return meta ? t(`actions.${meta.key}`) : humanize(action)
}

export function actionTone(action: string): AuditTone {
  return metaFor(action)?.tone ?? 'primary'
}
