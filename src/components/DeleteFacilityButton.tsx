'use client'

import { Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { ConfirmDialog } from './portal/ConfirmDialog'
import { useConfirmAction } from './portal/useConfirmAction'
import type { ConfirmOutcome } from './portal/useConfirmAction'
import { deleteFacilityAction } from '@/lib/facility-actions'

interface Props {
  id: string
}

export function DeleteFacilityButton({ id }: Props) {
  const t = useTranslations('facilities')

  const remove = useConfirmAction({
    successMessage: t('delete.done'),
    redirectsOnSuccess: true,
    run: async (): Promise<ConfirmOutcome> => {
      const formData = new FormData()
      formData.set('id', id)
      await deleteFacilityAction(formData)
      return { ok: false, error: t('delete.failed') }
    },
  })

  return (
    <>
      <button
        type="button"
        className="pt-ibtn pt-ibtn--bad"
        onClick={remove.openDialog}
        aria-label={t('delete.ariaLabel')}
        data-tooltip={t('delete.ariaLabel')}
        data-tooltip-pos="bottom"
      >
        <Trash2 size={18} strokeWidth={1.8} aria-hidden="true" />
      </button>

      <ConfirmDialog
        {...remove.dialogProps}
        title={t('delete.modalTitle')}
        text={t('delete.modalText')}
        cancelLabel={t('actions.cancel')}
        confirmLabel={t('delete.confirm')}
        pendingLabel={t('delete.deleting')}
        tone="danger"
      />
    </>
  )
}
