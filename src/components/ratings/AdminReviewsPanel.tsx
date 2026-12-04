import Link from 'next/link'
import { ChevronRight, MessageSquareText } from 'lucide-react'
import { getLocale, getTranslations } from 'next-intl/server'
import { Card, CardHead } from '@/components/portal/Card'
import { Notice } from '@/components/portal/Notice'
import { StateBlock } from '@/components/portal/StateBlock'
import { buildQuery } from '@/lib/dal'
import { listPublicReviews } from '@/lib/ratings-api'
import { formatRatingAverage } from '@/lib/ratings-format'
import { ReviewList } from './ReviewList'
import { ReviewModerationControl } from './ReviewModerationControl'
import { StarRating } from './StarRating'

interface Props {
  facilityId: string
  basePath: string
  cursor?: string
}

/** Platform view of a facility's published reviews, each with Hide. */
export async function AdminReviewsPanel({ facilityId, basePath, cursor }: Props) {
  const [t, locale, page] = await Promise.all([
    getTranslations('ratings'),
    getLocale(),
    listPublicReviews({ facilityId, cursor }),
  ])
  const { summary } = page

  return (
    <Card labelledBy="admin-reviews-title">
      <CardHead
        flat
        titleId="admin-reviews-title"
        title={t('admin.title')}
        sub={
          summary.count === 0
            ? t('admin.subtitleEmpty')
            : t('admin.subtitle', {
                average: formatRatingAverage(summary.average, locale),
                count: summary.count,
              })
        }
        actions={summary.count > 0 ? <StarRating value={summary.average} /> : undefined}
      />
      <div className="pt-cbody pt-stack">
        <Notice tone="info">{t('admin.hiddenNote')}</Notice>
        {page.items.length === 0 ? (
          <StateBlock
            variant="bare"
            compact
            icon={<MessageSquareText size={22} strokeWidth={1.8} />}
            title={t('reviews.emptyTitle')}
            message={t('admin.emptyMessage')}
          />
        ) : (
          <ReviewList
            reviews={page.items}
            renderActions={(review) => <ReviewModerationControl reviewId={review.id} />}
          />
        )}
        {page.nextCursor !== null || cursor ? (
          <nav className="pt-pager" aria-label={t('reviews.pagerLabel')}>
            {cursor ? (
              <Link href={buildQuery(basePath, { tab: 'reviews' })} className="pt-btn">
                {t('reviews.newest')}
              </Link>
            ) : (
              <span />
            )}
            {page.nextCursor !== null ? (
              <Link
                href={buildQuery(basePath, { tab: 'reviews', cursor: page.nextCursor })}
                className="pt-btn"
                rel="next"
              >
                {t('reviews.older')}
                <ChevronRight size={16} strokeWidth={1.8} aria-hidden="true" />
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </Card>
  )
}
