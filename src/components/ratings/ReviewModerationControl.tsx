'use client'

import { Eye, EyeOff, UserX } from 'lucide-react'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ReviewStatus } from '@spark/types'
import { REVIEW_MODERATION_REASON_MAX_LENGTH } from '@spark/types'
import { ConfirmDialog } from '@/components/portal/ConfirmDialog'
import { StatusPill } from '@/components/portal/StatusPill'
import { TextareaField } from '@/components/portal/TextareaField'
import { useConfirmAction } from '@/components/portal/useConfirmAction'
import { setReviewStatusAction } from '@/lib/ratings-actions'
import { moderationReasonSchema } from '@/lib/ratings-schema'

interface Props {
  reviewId: string
  initialStatus: ReviewStatus
  initialReason?: string | null
  authorSuspended?: boolean
}

/** Hide (with the reason the author will read) or restore one review; a hidden one stays listed, marked. */
export function ReviewModerationControl({
  reviewId,
  initialStatus,
  initialReason = null,
  authorSuspended = false,
}: Props) {
  const t = useTranslations('ratings.moderation')
  const tRatings = useTranslations('ratings')
  const [status, setStatus] = useState<ReviewStatus>(initialStatus)
  const [shownReason, setShownReason] = useState<string | null>(initialReason)
  const [reason, setReason] = useState('')
  const [rejected, setRejected] = useState(false)
  const target: ReviewStatus = status === 'PUBLISHED' ? 'HIDDEN' : 'PUBLISHED'
  const hiding = target === 'HIDDEN'
  const parsed = moderationReasonSchema.safeParse(reason)

  const { openDialog, dialogProps } = useConfirmAction({
    run: async () => {
      setRejected(false)
      const result = hiding
        ? await setReviewStatusAction(reviewId, 'HIDDEN', reason)
        : await setReviewStatusAction(reviewId, 'PUBLISHED')
      if (result.ok) return { ok: true }
      if (result.errorKey === 'errors.invalidReason') setRejected(true)
      return { ok: false, error: tRatings(result.errorKey) }
    },
    successMessage: hiding ? t('hidden') : t('restored'),
    onSuccess: () => {
      setStatus(target)
      setShownReason(hiding && parsed.success ? parsed.data : null)
    },
  })

  return (
    <div className="pt-stack">
      <div className="pt-cluster">
        {status === 'HIDDEN' ? (
          <StatusPill tone="warn" size="sm">
            {t('hiddenBadge')}
          </StatusPill>
        ) : null}
        {authorSuspended ? (
          <span
            tabIndex={0}
            data-tooltip={t('authorSuspendedHelp')}
            data-tooltip-pos="bottom"
            aria-label={`${t('authorSuspended')}: ${t('authorSuspendedHelp')}`}
          >
            <StatusPill tone="bad" size="sm" icon={<UserX size={13} strokeWidth={1.8} />}>
              {t('authorSuspended')}
            </StatusPill>
          </span>
        ) : null}
        <button
          type="button"
          className={`pt-btn pt-btn--sm${hiding ? ' pt-btn--danger-soft' : ''}`}
          onClick={() => {
            setReason('')
            setRejected(false)
            openDialog()
          }}
        >
          {hiding ? (
            <EyeOff size={14} strokeWidth={1.8} aria-hidden="true" />
          ) : (
            <Eye size={14} strokeWidth={1.8} aria-hidden="true" />
          )}
          {hiding ? t('hide') : t('unhide')}
        </button>
      </div>
      {status === 'HIDDEN' && shownReason ? (
        <p className="pt-feed__meta">{t('reasonShown', { reason: shownReason })}</p>
      ) : null}
      <ConfirmDialog
        {...dialogProps}
        tone={hiding ? 'danger' : 'pri'}
        title={hiding ? t('hideTitle') : t('unhideTitle')}
        text={hiding ? t('hideText') : t('unhideText')}
        cancelLabel={t('cancel')}
        confirmLabel={hiding ? t('hide') : t('unhide')}
        pendingLabel={t('working')}
        confirmDisabled={hiding && !parsed.success}
      >
        {hiding ? (
          <TextareaField
            id={`moderation-reason-${reviewId}`}
            label={t('reasonLabel')}
            value={reason}
            onChange={(value) => {
              setRejected(false)
              setReason(value)
            }}
            required
            maxLength={REVIEW_MODERATION_REASON_MAX_LENGTH}
            invalid={!parsed.success || rejected}
            invalidMessage={rejected ? t('reasonRejected') : t('reasonInvalid')}
          />
        ) : null}
      </ConfirmDialog>
    </div>
  )
}
