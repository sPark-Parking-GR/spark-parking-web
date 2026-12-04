'use client'

import { useTranslations } from 'next-intl'
import { revokeInviteAction } from '@/lib/invite-actions'
import type { InviteActionResult } from '@/lib/invite-actions'
import { ConfirmDialog } from './portal/ConfirmDialog'
import { useConfirmAction } from './portal/useConfirmAction'
import type { ConfirmOutcome } from './portal/useConfirmAction'

interface Props {
  id: string
}

const INITIAL_STATE: InviteActionResult = { ok: true }

export function RevokeInviteButton({ id }: Props) {
  const t = useTranslations('onboarding')

  const revoke = useConfirmAction({
    successMessage: t('revoke.done'),
    run: async (): Promise<ConfirmOutcome> => {
      const formData = new FormData()
      formData.set('id', id)
      const result = await revokeInviteAction(INITIAL_STATE, formData)
      return result.ok ? { ok: true } : { ok: false, error: result.detail ?? t(result.errorKey) }
    },
  })

  return (
    <>
      <button
        type="button"
        className="pt-btn pt-btn--sm pt-btn--danger-soft"
        onClick={revoke.openDialog}
      >
        {t('revoke.trigger')}
      </button>

      <ConfirmDialog
        {...revoke.dialogProps}
        title={t('revoke.modalTitle')}
        text={t('revoke.modalText')}
        cancelLabel={t('actions.cancel')}
        confirmLabel={t('revoke.confirm')}
        pendingLabel={t('revoke.revoking')}
        tone="danger"
      />
    </>
  )
}
