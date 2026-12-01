'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Archive } from 'lucide-react'
import { ConfirmDialog } from '@/components/portal/ConfirmDialog'
import { useConfirmAction } from '@/components/portal/useConfirmAction'
import type { ConfirmOutcome } from '@/components/portal/useConfirmAction'
import { TextareaField } from '@/components/portal/TextareaField'

const REASON_MIN = 3

export interface ArchiveDialogLabels {
  /** Accessible name of the trigger; the plan name is appended for the icon-only form. */
  trigger: string
  tooltip: string
  title: string
  text: string
  reasonLabel: string
  reasonPlaceholder: string
  reasonTooShort: string
  cancel: string
  confirm: string
  archiving: string
  done: string
}

interface Props {
  planName: string
  iconOnly?: boolean
  labels: ArchiveDialogLabels
  /** Resolves to the message to show when the archive was refused, or null when it went through. */
  onArchive: (reason: string | undefined) => Promise<string | null>
}

/** Danger trigger + confirm dialog with an optional reason, shared by driver and operator plans. */
export function ArchivePlanDialogButton({ planName, iconOnly = false, labels, onArchive }: Props) {
  const router = useRouter()
  const [reason, setReason] = useState('')

  const trimmed = reason.trim()
  const reasonInvalid = trimmed.length > 0 && trimmed.length < REASON_MIN

  const archive = useConfirmAction({
    successMessage: labels.done,
    onSuccess: () => router.refresh(),
    run: async (): Promise<ConfirmOutcome> => {
      const refusal = await onArchive(trimmed || undefined)
      return refusal ? { ok: false, error: refusal } : { ok: true }
    },
  })

  const openDialog = () => {
    setReason('')
    archive.openDialog()
  }

  return (
    <>
      {iconOnly ? (
        <button
          type="button"
          className="pt-ibtn pt-ibtn--sm pt-ibtn--bad"
          onClick={openDialog}
          aria-label={`${labels.trigger}: ${planName}`}
          data-tooltip={labels.tooltip}
        >
          <Archive size={16} strokeWidth={1.8} aria-hidden="true" />
        </button>
      ) : (
        <button type="button" className="pt-btn pt-btn--danger-soft" onClick={openDialog}>
          <Archive size={16} strokeWidth={1.8} aria-hidden="true" />
          {labels.trigger}
        </button>
      )}

      <ConfirmDialog
        {...archive.dialogProps}
        title={labels.title}
        text={labels.text}
        tone="danger"
        cancelLabel={labels.cancel}
        confirmLabel={labels.confirm}
        pendingLabel={labels.archiving}
        confirmDisabled={reasonInvalid}
      >
        <TextareaField
          id="archive-reason"
          label={labels.reasonLabel}
          value={reason}
          onChange={setReason}
          placeholder={labels.reasonPlaceholder}
          disabled={archive.dialogProps.pending}
          invalid={reasonInvalid}
          invalidMessage={labels.reasonTooShort}
        />
      </ConfirmDialog>
    </>
  )
}
