'use client'

import { useTranslations } from 'next-intl'
import { resendInviteAction } from '@/lib/invite-actions'
import type { ResendInviteResult } from '@/lib/invite-actions'
import { ConfirmDialog } from './portal/ConfirmDialog'
import { useConfirmAction } from './portal/useConfirmAction'
import type { ConfirmOutcome } from './portal/useConfirmAction'

interface Props {
  id: string
}

const INITIAL_STATE: ResendInviteResult = { ok: true, delivered: true }

export function ResendInviteButton({ id }: Props) {
  const t = useTranslations('onboarding')

  const resend = useConfirmAction({
    successMessage: t('resend.done'),
    run: async (): Promise<ConfirmOutcome> => {
      const formData = new FormData()
      formData.set('id', id)
      const result = await resendInviteAction(INITIAL_STATE, formData)
      if (!result.ok) return { ok: false, error: result.detail ?? t(result.errorKey) }
      // Resending mints a new token and destroys the old one, so a failed delivery
      // has to be said out loud: the previous link is already dead either way.
      return result.delivered ? { ok: true } : { ok: true, warning: t('resend.notDelivered') }
    },
  })

  return (
    <>
      <button type="button" className="pt-btn pt-btn--sm" onClick={resend.openDialog}>
        {t('resend.trigger')}
      </button>

      <ConfirmDialog
        {...resend.dialogProps}
        title={t('resend.modalTitle')}
        text={t('resend.modalText')}
        cancelLabel={t('actions.cancel')}
        confirmLabel={t('resend.confirm')}
        pendingLabel={t('resend.sending')}
      />
    </>
  )
}
