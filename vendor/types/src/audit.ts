/**
 * Every AuditLog.action the API writes today, in one list both apps read.
 *
 * Public contract, duplicated byte for byte into the web repo's vendor/types: the API's
 * test fails when a writer emits an action missing here, and the web's test fails when an
 * action here has no human label. Between them an action can no longer reach the audit
 * page unlabelled and unfilterable.
 *
 * Add a new action here in the same change as its writer. Renaming one moves the old name
 * to LEGACY_AUDIT_ACTIONS (rows already written keep it forever) and records the pair in
 * AUDIT_ACTION_ALIASES so a filter on the new name still finds the old rows.
 */
export const AUDIT_ACTIONS = [
  'account.deleted',

  'password.reset_requested',
  'password.reset_completed',
  'password.change_requested',
  'password.changed',

  'auth.signed_in',
  'auth.sign_in_failed',
  'auth.signed_out',
  'auth.mfa_enrolled',
  'auth.mfa_disabled',
  'auth.mfa_challenge_issued',
  'auth.mfa_challenge_failed',
  'auth.mfa_recovery_used',
  'auth.mfa_recovery_regenerated',
  'auth.mfa_reset',

  'booking.created',
  'booking.confirmed',
  'booking.cancelled',
  'booking.refunded',
  'booking.refund_requested',
  'booking.refund_failed',
  'booking.payment_failed',
  'booking.checked_in',
  'booking.checked_out',
  'booking.retention_purged',

  'payment.succeeded_after_final_state',
  'payment.succeeded_after_expiry',
  'payment.refunded_externally',

  'wallet_entry.retention_purged',

  'facility.created',
  'facility.updated',
  'facility.archived',
  'facility.restored',
  'facility.tombstoned',
  'facility.purged',
  'facility.managers_changed',
  'facility.tariff_assigned',
  'facility.tariff_unassigned',

  'facility.bulk.enable',
  'facility.bulk.disable',
  'facility.bulk.deploy',
  'facility.bulk.delete',
  'facility.bulk.publish',
  'facility.bulk.unpublish',
  'facility.bulk.assignTariff',

  'facility_report.status_changed',
  'review.hidden',
  'review.restored',
  'review.replied',
  'review.reply_deleted',
  'review.burst_detected',

  'tariff_plan.created',
  'tariff_plan.updated',
  'tariff_plan.archived',
  'tariff_plan.restored',
  'tariff_plan.tombstoned',
  'tariff_plan.purged',
  'tariff_plan.managers_changed',

  'operator.self_registered',
  'operator.verified',
  'operator.archived',
  'operator.restored',
  'operator.tombstoned',
  'operator.purged',
  'operator.suspended',
  'operator.reactivated',
  'operator.profile_updated',
  'operator.tax_id_claimed',
  'operator.onboarding_completed',

  'operator_member.removed',
  'operator_member.role_changed',
  'operator_member.scopes_changed',

  'operator_subscription.assigned',
  'operator_subscription.override_set',
  'operator_subscription.upgrade_requested',
  'operator_subscription.quota_threshold_warned',
  'operator_subscription.trial_started',
  'operator_subscription.trial_reminder_sent',
  'operator_subscription.billing_event_processed',
  'operator_subscription.provider_subscription_cancelled',
  'operator_subscription.provider_cancel_failed',

  'subscription_plan.created',
  'subscription_plan.updated',
  'subscription_plan.archived',

  'driver_subscription.assigned',
  'driver_subscription.override_set',
  'driver_subscription.billing_event_processed',
  'driver_subscription.savings_summary_sent',
  'driver_subscription.provider_subscription_cancelled',
  'driver_subscription.provider_cancel_failed',
  'driver_subscription.retention_purged',

  'driver_subscription_plan.created',
  'driver_subscription_plan.updated',
  'driver_subscription_plan.archived',

  'user.archived',
  'user.restored',
  'user.tombstoned',
  'user.purged',
  'user.purge_anonymised',
  'user.role_changed',
  'user.demotion_requested',
  'user.demotion_rejected',
  'user.demoted',
  'user.sessions_revoked',

  'invite.created',
  'invite.accepted',
  'invite.resent',
  'invite.revoked',
  'invite.superseded',

  'admin_invite.created',
  'admin_invite.resent',
  'admin_invite.revoked',
  'admin_invite.accepted',
  'admin_invite.superseded',

  'lifecycle.purge_requested',
  'lifecycle.purge_approved',
  'lifecycle.purge_rejected',
  'lifecycle.purged',

  'mobile_auth.signed_up',
  'mobile_auth.reactivated',
  'mobile_auth.identity_linked',
  'mobile_auth.credentials_superseded',
  'mobile_auth.email_verified',
  'mobile_auth.deactivated',
  'mobile_auth.account_deleted',
  'mobile_auth.unverified_account_expired',

  'mobile_password.reset_requested',
  'mobile_password.reset_completed',
  'mobile_password.change_requested',
  'mobile_password.changed',

  'mobile_user.suspended',
  'mobile_user.reactivated',
  'mobile_user.sessions_revoked',
  'mobile_user.erased',
  'mobile_user.retention_purged',

  'system_flag.updated',
  'ingestion.backlog.updated',

  'audit.exported',
  'audit.payload_viewed',
  'audit.operator_exported',
] as const

export type AuditAction = (typeof AUDIT_ACTIONS)[number]

/**
 * Actions no writer emits any more but rows from before the change still carry. They keep
 * their labels because the audit log is a historical record: retiring one would orphan the
 * past.
 */
export const LEGACY_AUDIT_ACTIONS = [
  'facility.deactivated',
  'tariff_plan.deleted',
  'tariff_plan.deactivated',
  'system_flag.update',
  'ingestion.backlog.update',
] as const

export type LegacyAuditAction = (typeof LEGACY_AUDIT_ACTIONS)[number]

/**
 * Current name -> the older names of the very same event. A filter on the current name
 * matches all of them, so a rename never splits one event's history in two.
 */
export const AUDIT_ACTION_ALIASES: Partial<Record<AuditAction, readonly LegacyAuditAction[]>> = {
  'system_flag.updated': ['system_flag.update'],
  'ingestion.backlog.updated': ['ingestion.backlog.update'],
}
