'use client'

import { useActionState, useId, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { sendAdminInviteAction } from '@/lib/admin-invite-actions'
import type { SendAdminInviteResult } from '@/lib/admin-invite-actions'
import { InviteFormCard } from './InviteFormCard'
import { ADMIN_INVITE_EMAIL_ID } from '@/lib/invite-field-ids'
import { Field } from './portal/Field'
import { Notice } from './portal/Notice'

const INITIAL_STATE: SendAdminInviteResult = { ok: true, delivered: true }

export function AdminInviteForm() {
  const t = useTranslations('adminInvites')
  const formRef = useRef<HTMLFormElement>(null)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const nameId = useId()

  const [state, formAction, isPending] = useActionState(
    async (prev: SendAdminInviteResult, formData: FormData) => {
      const result = await sendAdminInviteAction(prev, formData)
      if (result.ok) formRef.current?.reset()
      return result
    },
    INITIAL_STATE,
  )

  const settled = hasSubmitted && !isPending

  return (
    <InviteFormCard
      title={t('form.heading')}
      formRef={formRef}
      action={formAction}
      onSubmit={() => setHasSubmitted(true)}
      submitLabel={t('form.sendInvite')}
      pendingLabel={t('form.sending')}
      notices={
        <>
          {settled && !state.ok ? (
            <Notice tone="bad" role="alert">
              {state.detail ?? t(state.errorKey)}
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
      <Field id={ADMIN_INVITE_EMAIL_ID} label={t('form.emailLabel')} required>
        <input
          id={ADMIN_INVITE_EMAIL_ID}
          className="pt-input"
          type="email"
          name="email"
          required
          disabled={isPending}
        />
      </Field>
      <Field id={nameId} label={t('form.displayNameLabel')}>
        <input
          id={nameId}
          className="pt-input"
          type="text"
          name="displayName"
          disabled={isPending}
        />
      </Field>
    </InviteFormCard>
  )
}
