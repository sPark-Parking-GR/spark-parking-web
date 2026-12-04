'use client'

import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ReviewStatus } from '@spark/types'
import { ConfirmDialog } from '@/components/portal/ConfirmDialog'
import { StatusPill } from '@/components/portal/StatusPill'
import { useConfirmAction } from '@/components/portal/useConfirmAction'
import { setReviewStatusAction } from '@/lib/ratings-actions'

/**
 * Hide or restore one review for the platform. The listing only returns published reviews, so
 * a review hidden here stays on screen as hidden, with Restore, until the page is reloaded.
 */
export function ReviewModerationControl({ reviewId }: { reviewId: string }) {
  const t = useTranslations('ratings.moderation')
  const tRatings = useTranslations('ratings')
  const [status, setStatus] = useState<ReviewStatus>('PUBLISHED')
  const target: ReviewStatus = status === 'PUBLISHED' ? 'HIDDEN' : 'PUBLISHED'
  const hiding = target === 'HIDDEN'

  const { openDialog, dialogProps } = useConfirmAction({
    run: async () => {
      const result = await setReviewStatusAction(reviewId, target)
      return result.ok ? { ok: true } : { ok: false, error: tRatings(result.errorKey) }
    },
    successMessage: hiding ? t('hidden') : t('restored'),
    onSuccess: () => setStatus(target),
  })

  return (
    <div className="pt-cluster">
      {status === 'HIDDEN' ? (
        <StatusPill tone="warn" size="sm">
          {t('hiddenBadge')}
        </StatusPill>
      ) : null}
      <button
        type="button"
        className={`pt-btn pt-btn--sm${hiding ? ' pt-btn--danger-soft' : ''}`}
        onClick={openDialog}
      >
        {hiding ? (
          <EyeOff size={14} strokeWidth={1.8} aria-hidden="true" />
        ) : (
          <Eye size={14} strokeWidth={1.8} aria-hidden="true" />
        )}
        {hiding ? t('hide') : t('unhide')}
      </button>
      <ConfirmDialog
        {...dialogProps}
        tone={hiding ? 'danger' : 'pri'}
        title={hiding ? t('hideTitle') : t('unhideTitle')}
        text={hiding ? t('hideText') : t('unhideText')}
        cancelLabel={t('cancel')}
        confirmLabel={hiding ? t('hide') : t('unhide')}
        pendingLabel={t('working')}
      />
    </div>
  )
}
