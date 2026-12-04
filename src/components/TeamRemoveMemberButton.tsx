'use client'

import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { removeMemberAction } from '@/lib/team-actions'
import { ConfirmDialog } from './portal/ConfirmDialog'
import { useConfirmAction } from './portal/useConfirmAction'
import type { ConfirmOutcome } from './portal/useConfirmAction'

interface Props {
  operatorId: string
  userId: string
  email: string
}

export function TeamRemoveMemberButton({ operatorId, userId, email }: Props) {
  const t = useTranslations('team')
  const router = useRouter()

  const remove = useConfirmAction({
    successMessage: t('remove.done'),
    onSuccess: () => router.refresh(),
    run: async (): Promise<ConfirmOutcome> => {
      const result = await removeMemberAction(operatorId, userId)
      return result.ok ? { ok: true } : { ok: false, error: result.detail ?? t(result.errorKey) }
    },
  })

  return (
    <>
      <button
        type="button"
        className="pt-btn pt-btn--sm pt-btn--danger-soft"
        onClick={remove.openDialog}
      >
        {t('remove.trigger')}
      </button>

      <ConfirmDialog
        {...remove.dialogProps}
        title={t('remove.modalTitle')}
        text={t('remove.body', { email })}
        cancelLabel={t('cancel')}
        confirmLabel={t('remove.confirm')}
        pendingLabel={t('remove.confirming')}
        tone="danger"
      />
    </>
  )
}
