import { BadgeCheck } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { PublicReview } from '@spark/types'
import { StatusPill } from '@/components/portal/StatusPill'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { StarRating } from './StarRating'

interface Props<R extends PublicReview> {
  reviews: readonly R[]
  /** Controls under a review (reply, hide). Called while rendering, so it may return a client component. */
  renderActions?: (review: R) => ReactNode
  /** Context beside the author (which facility, in a list spanning many). */
  renderMeta?: (review: R) => ReactNode
}

function ReviewItem({
  review,
  actions,
  meta,
}: {
  review: PublicReview
  actions: ReactNode
  meta: ReactNode
}) {
  const t = useTranslations('ratings.review')
  const tAmenities = useTranslations('amenities')
  const f = useDashboardFormatters()

  return (
    <li>
      <div className="pt-feed__head">
        <StarRating value={review.rating} />
        <span className="pt-feed__author">{review.authorName}</span>
        {meta}
        {review.verifiedVisit ? (
          <StatusPill tone="good" size="sm" icon={<BadgeCheck size={13} strokeWidth={1.8} />}>
            {t('verifiedVisit')}
          </StatusPill>
        ) : null}
        <time className="pt-feed__meta" dateTime={review.createdAt}>
          {f.dateTime(review.createdAt, { dateStyle: 'medium' })}
        </time>
      </div>
      {review.body ? <p className="pt-feed__body">{review.body}</p> : null}
      {review.amenityRatings.length > 0 ? (
        <ul className="pt-cluster" aria-label={t('amenityRatings')}>
          {review.amenityRatings.map((entry) => (
            <li key={entry.amenity}>
              <StatusPill tone="neutral" size="sm">
                {tAmenities(`items.${entry.amenity}`)}
                <StarRating value={entry.rating} />
              </StatusPill>
            </li>
          ))}
        </ul>
      ) : null}
      {review.ownerReply ? (
        <div className="pt-feed__reply">
          <b>{t('ownerReply')}</b>
          {review.ownerReply.stale ? (
            <StatusPill tone="warn" size="sm">
              {t('replyStale')}
            </StatusPill>
          ) : null}
          <p>{review.ownerReply.body}</p>
          <span className="pt-feed__meta">
            {f.dateTime(review.ownerReply.repliedAt, { dateStyle: 'medium' })}
          </span>
        </div>
      ) : null}
      {actions}
    </li>
  )
}

export function ReviewList<R extends PublicReview>({
  reviews,
  renderActions,
  renderMeta,
}: Props<R>) {
  return (
    <ul className="pt-feed">
      {reviews.map((review) => (
        <ReviewItem
          key={review.id}
          review={review}
          actions={renderActions?.(review) ?? null}
          meta={renderMeta?.(review) ?? null}
        />
      ))}
    </ul>
  )
}
