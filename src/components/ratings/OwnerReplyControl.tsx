'use client'

import { MessageSquareReply, Pencil, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import type { PublicReview } from '@spark/types'
import { REVIEW_BODY_MAX_LENGTH } from '@spark/types'
import { UpgradeLink } from '@/components/PlanGate'
import { ConfirmDialog } from '@/components/portal/ConfirmDialog'
import { Notice } from '@/components/portal/Notice'
import { TextareaField } from '@/components/portal/TextareaField'
import { useConfirmAction } from '@/components/portal/useConfirmAction'
import { deleteReplyAction, replyToReviewAction } from '@/lib/ratings-actions'
import type { RatingsActionResult } from '@/lib/ratings-actions'

function errorNode(
  t: ReturnType<typeof useTranslations>,
  result: Extract<RatingsActionResult, { ok: false }>,
): ReactNode {
  return result.errorKey === 'errors.featureRequired' ||
    result.errorKey === 'errors.trialExpired' ? (
    <span className="pt-cluster">
      <span>{t(result.errorKey)}</span>
      <UpgradeLink />
    </span>
  ) : (
    t(result.errorKey)
  )
}

function ReplyDialog({ review, onDone }: { review: PublicReview; onDone: () => void }) {
  const t = useTranslations('ratings.reply')
  const tRatings = useTranslations('ratings')
  const [text, setText] = useState(review.ownerReply?.body ?? '')
  const trimmed = text.trim()

  const { openDialog, dialogProps } = useConfirmAction({
    run: async () => {
      const result = await replyToReviewAction(review.id, trimmed)
      return result.ok ? { ok: true } : { ok: false, error: errorNode(tRatings, result) }
    },
    successMessage: t('saved'),
    onSuccess: onDone,
  })

  return (
    <>
      <button
        type="button"
        className="pt-btn pt-btn--sm"
        onClick={() => {
          setText(review.ownerReply?.body ?? '')
          openDialog()
        }}
      >
        {review.ownerReply ? (
          <Pencil size={14} strokeWidth={1.8} aria-hidden="true" />
        ) : (
          <MessageSquareReply size={14} strokeWidth={1.8} aria-hidden="true" />
        )}
        {review.ownerReply ? t('edit') : t('write')}
      </button>
      <ConfirmDialog
        {...dialogProps}
        title={review.ownerReply ? t('editTitle') : t('writeTitle')}
        text={t('publicNote', { author: review.authorName })}
        cancelLabel={t('cancel')}
        confirmLabel={t('save')}
        pendingLabel={t('saving')}
        confirmDisabled={trimmed.length === 0}
      >
        <TextareaField
          id={`reply-${review.id}`}
          label={t('label')}
          value={text}
          onChange={setText}
          maxLength={REVIEW_BODY_MAX_LENGTH}
          invalid={trimmed.length === 0}
          invalidMessage={t('required')}
        />
      </ConfirmDialog>
    </>
  )
}

function DeleteReplyDialog({ review, onDone }: { review: PublicReview; onDone: () => void }) {
  const t = useTranslations('ratings.reply')
  const tRatings = useTranslations('ratings')

  const { openDialog, dialogProps } = useConfirmAction({
    run: async () => {
      const result = await deleteReplyAction(review.id)
      return result.ok ? { ok: true } : { ok: false, error: errorNode(tRatings, result) }
    },
    successMessage: t('deleted'),
    onSuccess: onDone,
  })

  return (
    <>
      <button type="button" className="pt-btn pt-btn--sm pt-btn--danger-soft" onClick={openDialog}>
        <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
        {t('delete')}
      </button>
      <ConfirmDialog
        {...dialogProps}
        tone="danger"
        title={t('deleteTitle')}
        text={t('deleteText')}
        cancelLabel={t('cancel')}
        confirmLabel={t('deleteConfirm')}
        pendingLabel={t('deleting')}
      />
    </>
  )
}

/** Write, edit or remove the business's public reply to one review. Owners only: the caller decides. */
export function OwnerReplyControl({ review }: { review: PublicReview }) {
  const router = useRouter()
  const refresh = () => router.refresh()

  const t = useTranslations('ratings.reply')

  return (
    <div className="pt-stack">
      {review.ownerReply?.stale ? <Notice tone="warn">{t('staleNudge')}</Notice> : null}
      <div className="pt-cluster">
        <ReplyDialog review={review} onDone={refresh} />
        {review.ownerReply ? <DeleteReplyDialog review={review} onDone={refresh} /> : null}
      </div>
    </div>
  )
}
