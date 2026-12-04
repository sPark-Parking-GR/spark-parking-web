'use client'

import { useEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { ConfirmDialog } from '@/components/portal/ConfirmDialog'
import { useConfirmAction } from '@/components/portal/useConfirmAction'
import type { ConfirmOutcome } from '@/components/portal/useConfirmAction'
import { DefaultReplacementModal } from './DefaultReplacementModal'
import { deleteTariffPlanAction, getTariffAssignmentsAction } from '@/lib/tariff-actions'
import type { TariffPlanListItem } from '@/lib/tariff-api'

interface Props {
  planId: string
  plans?: TariffPlanListItem[]
}

export function DeleteTariffButton({ planId, plans }: Props) {
  const t = useTranslations('tariffs.delete')
  const tTariffs = useTranslations('tariffs')
  const [count, setCount] = useState<number | null>(null)
  const [requiresReplacement, setRequiresReplacement] = useState(false)
  const [replacementError, setReplacementError] = useState<string | null>(null)
  const newDefaultPlanId = useRef<string | undefined>(undefined)

  const remove = useConfirmAction({
    successMessage: t('done'),
    redirectsOnSuccess: true,
    run: async (): Promise<ConfirmOutcome> => {
      const res = await deleteTariffPlanAction(planId, newDefaultPlanId.current)
      if (res.ok) return { ok: true }
      const message = res.detail ?? tTariffs(res.errorKey)
      if (res.requiresDefaultReplacement) {
        setRequiresReplacement(true)
        setReplacementError(newDefaultPlanId.current ? message : null)
      }
      return { ok: false, error: message }
    },
  })
  const { open, onClose, onConfirm, pending } = remove.dialogProps

  useEffect(() => {
    if (!open) return
    setCount(null)
    setRequiresReplacement(false)
    newDefaultPlanId.current = undefined
    // WHY: assignment count reflects live facility→plan links, fetched fresh each
    // time the modal opens so the confirm copy can't show a stale number.
    getTariffAssignmentsAction(planId)
      .then((res) => setCount(res?.count ?? null))
      .catch(() => setCount(null))
  }, [open, planId])

  const candidates = (plans ?? [])
    .filter((p) => p.id !== planId && p.isActive && p.vehicleTypes.length === 0)
    .map((p) => ({ id: p.id, name: p.name }))

  const body =
    count !== null && count > 0 ? `${t('body')} ${t('affectedFacilities', { count })}` : t('body')

  return (
    <>
      <button
        type="button"
        className="pt-ibtn pt-ibtn--bad"
        onClick={remove.openDialog}
        aria-label={t('buttonLabel')}
        data-tooltip={t('tooltip')}
        data-tooltip-pos="bottom"
      >
        <Trash2 size={18} strokeWidth={1.8} aria-hidden="true" />
      </button>

      <ConfirmDialog
        {...remove.dialogProps}
        open={open && !requiresReplacement}
        title={t('title')}
        text={body}
        tone="danger"
        cancelLabel={t('cancel')}
        confirmLabel={t('confirm')}
        pendingLabel={t('deleting')}
      />

      <DefaultReplacementModal
        open={open && requiresReplacement}
        onClose={() => {
          setRequiresReplacement(false)
          onClose()
        }}
        candidates={candidates}
        pending={pending}
        error={replacementError}
        onConfirm={(id) => {
          newDefaultPlanId.current = id
          onConfirm()
        }}
      />
    </>
  )
}
