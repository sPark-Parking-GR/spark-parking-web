'use client'

import { useActionState, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { sendInviteAction } from '@/lib/invite-actions'
import type { SendInviteResult } from '@/lib/invite-actions'
import { InviteFormCard } from './InviteFormCard'
import { OPERATOR_INVITE_EMAIL_ID } from '@/lib/invite-field-ids'
import { Field } from './portal/Field'
import { Notice } from './portal/Notice'

const INITIAL_STATE: SendInviteResult = { ok: true, delivered: true }

export function InviteForm() {
  const t = useTranslations('onboarding')
  const formRef = useRef<HTMLFormElement>(null)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  // Controlled so a refusal (already registered, not permitted) leaves the address in
  // place: React 19 clears an uncontrolled action form, and retyping it was the price of
  // every error message.
  const [email, setEmail] = useState('')

  const [state, formAction, isPending] = useActionState(
    async (prev: SendInviteResult, formData: FormData) => {
      const result = await sendInviteAction(prev, formData)
      if (result.ok) {
        formRef.current?.reset()
        setEmail('')
      }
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
          {settled && state.ok && state.delivered ? (
            <Notice tone="good" role="status">
              {t('form.sent')}
            </Notice>
          ) : null}
          {settled && state.ok && !state.delivered ? (
            <Notice tone="warn" role="alert">
              {t('form.notDelivered')}
            </Notice>
          ) : null}
        </>
      }
    >
      <Field id={OPERATOR_INVITE_EMAIL_ID} label={t('form.emailLabel')} required>
        <input
          id={OPERATOR_INVITE_EMAIL_ID}
          className="pt-input"
          type="email"
          name="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          disabled={isPending}
        />
      </Field>
    </InviteFormCard>
  )
}
