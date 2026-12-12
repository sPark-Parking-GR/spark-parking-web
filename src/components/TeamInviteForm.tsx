'use client'

import { useActionState, useId, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { inviteMemberAction } from '@/lib/team-actions'
import type { InviteMemberResult } from '@/lib/team-actions'
import { TEAM_MEMBER_ROLES } from '@/lib/team-types'
import { InviteFormCard } from './InviteFormCard'
import { TEAM_INVITE_EMAIL_ID } from '@/lib/invite-field-ids'
import { Field } from './portal/Field'
import { Notice } from './portal/Notice'
import { UpgradeLink } from './PlanGate'

const INITIAL_STATE: InviteMemberResult = { ok: true, delivered: true }

// The facilities page has always disabled its create button at the plan limit; this form
// let you fill it in and refused at submit instead. Same limit, two different manners.
export function TeamInviteForm({ hasSeatHeadroom = true }: { hasSeatHeadroom?: boolean }) {
  const t = useTranslations('team')
  const tRole = useTranslations('team.roleOptions')
  const formRef = useRef<HTMLFormElement>(null)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const roleId = useId()

  const [state, formAction, isPending] = useActionState(
    async (prev: InviteMemberResult, formData: FormData) => {
      const result = await inviteMemberAction(prev, formData)
      if (result.ok) formRef.current?.reset()
      return result
    },
    INITIAL_STATE,
  )

  const isSeatLimit = !state.ok && state.errorKey === 'errors.seatLimitReached'
  // A refusal at submit also means no headroom, even if the page rendered before the last
  // seat went — so the control locks either way.
  const atSeatLimit = !hasSeatHeadroom || isSeatLimit
  const settled = hasSubmitted && !isPending

  const upgrade = <UpgradeLink label={t('upgradeCta')} />
  const needsUpgrade =
    !state.ok &&
    (state.errorKey === 'errors.featureRequired' || state.errorKey === 'errors.trialExpired')

  return (
    <InviteFormCard
      title={t('form.heading')}
      formRef={formRef}
      action={formAction}
      onSubmit={() => setHasSubmitted(true)}
      submitLabel={t('form.sendInvite')}
      pendingLabel={t('form.sending')}
      submitDisabled={atSeatLimit}
      submitTooltip={atSeatLimit ? t('form.seatLimitMessage') : undefined}
      notices={
        <>
          {!hasSeatHeadroom && !isSeatLimit ? (
            <Notice tone="warn" role="status">
              {t('form.seatLimitMessage')} {upgrade}
            </Notice>
          ) : null}
          {settled && !state.ok && isSeatLimit ? (
            <Notice tone="warn" role="status">
              {state.detail ?? t('form.seatLimitMessage')} {upgrade}
            </Notice>
          ) : null}
          {settled && !state.ok && !isSeatLimit ? (
            <Notice tone="bad" role="alert">
              {state.detail ?? t(state.errorKey)} {needsUpgrade ? upgrade : null}
            </Notice>
          ) : null}
          {settled && state.ok && !state.delivered ? (
            <Notice tone="warn" role="alert">
              {t('form.sentNotDelivered')}
            </Notice>
          ) : null}
          {settled && state.ok && state.delivered ? (
            <Notice tone="good" role="status">
              {t('form.sent')}
            </Notice>
          ) : null}
        </>
      }
    >
      <Field id={TEAM_INVITE_EMAIL_ID} label={t('form.emailLabel')} required>
        <input
          id={TEAM_INVITE_EMAIL_ID}
          className="pt-input"
          type="email"
          name="email"
          required
          disabled={isPending}
        />
      </Field>
      <Field id={roleId} label={t('form.roleLabel')}>
        <select
          id={roleId}
          className="pt-select"
          name="role"
          defaultValue="STAFF"
          disabled={isPending}
        >
          {TEAM_MEMBER_ROLES.map((role) => (
            <option key={role} value={role}>
              {tRole(role)}
            </option>
          ))}
        </select>
      </Field>
    </InviteFormCard>
  )
}
