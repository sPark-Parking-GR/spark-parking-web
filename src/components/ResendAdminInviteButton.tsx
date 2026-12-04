'use client'

import { useTranslations } from 'next-intl'
import { resendAdminInviteAction } from '@/lib/admin-invite-actions'
import type { ResendAdminInviteResult } from '@/lib/admin-invite-actions'
import { ConfirmDialog } from './portal/ConfirmDialog'
import { useConfirmAction } from './portal/useConfirmAction'
import type { ConfirmOutcome } from './portal/useConfirmAction'

interface Props {
  id: string
}

const INITIAL_STATE: ResendAdminInviteResult = { ok: true, delivered: true }

export function ResendAdminInviteButton({ id }: Props) {
  const t = useTranslations('adminInvites')

  const resend = useConfirmAction({
    successMessage: t('resend.done'),
    run: async (): Promise<ConfirmOutcome> => {
      const formData = new FormData()
      formData.set('id', id)
      const result = await resendAdminInviteAction(INITIAL_STATE, formData)
      if (!result.ok) return { ok: false, error: result.detail ?? t(result.errorKey) }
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
        pendingLabel={t('resend.resending')}
      />
    </>
  )
}
