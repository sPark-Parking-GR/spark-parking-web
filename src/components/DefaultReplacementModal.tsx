'use client'

import { useId, useState } from 'react'
import { useTranslations } from 'next-intl'
import { ConfirmDialog } from '@/components/portal/ConfirmDialog'
import { Field } from '@/components/portal/Field'
import { Notice } from '@/components/portal/Notice'

export interface DefaultReplacementCandidate {
  id: string
  name: string
}

interface Props {
  open: boolean
  onClose: () => void
  candidates: DefaultReplacementCandidate[]
  pending: boolean
  error: string | null
  onConfirm: (newDefaultPlanId: string) => void
}

export function DefaultReplacementModal({
  open,
  onClose,
  candidates,
  pending,
  error,
  onConfirm,
}: Props) {
  const [selected, setSelected] = useState<string>(candidates[0]?.id ?? '')
  const t = useTranslations('tariffs.defaultReplacement')
  const selectId = useId()

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title={t('title')}
      text={t('body')}
      cancelLabel={t('cancel')}
      confirmLabel={t('confirm')}
      pendingLabel={t('saving')}
      pending={pending}
      confirmDisabled={candidates.length === 0 || !selected}
      onConfirm={() => onConfirm(selected)}
      notice={
        error ? (
          <Notice tone="bad" role="alert">
            {error}
          </Notice>
        ) : null
      }
    >
      {candidates.length === 0 ? (
        <Notice tone="warn" role="status">
          {t('noCandidates')}
        </Notice>
      ) : (
        <Field id={selectId} label={t('label')}>
          <select
            id={selectId}
            className="pt-select"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            disabled={pending}
          >
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      )}
    </ConfirmDialog>
  )
}
