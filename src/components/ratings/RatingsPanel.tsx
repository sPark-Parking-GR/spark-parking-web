import Link from 'next/link'
import { ChevronRight, MessageSquareText, Star } from 'lucide-react'
import { getLocale, getTranslations } from 'next-intl/server'
import type { OperatorReviewPage } from '@spark/types'
import { Card, CardHead } from '@/components/portal/Card'
import { LockedFeature } from '@/components/portal/LockedFeature'
import { StateBlock } from '@/components/portal/StateBlock'
import { StatCard } from '@/components/StatCard'
import { buildQuery } from '@/lib/dal'
import { isFeatureRequiredError } from '@/lib/plan-limit'
import { getOperatorRatingsOverview, listOperatorReviews } from '@/lib/ratings-api'
import { formatRatingAverage } from '@/lib/ratings-format'
import type { ReviewListFilters } from '@/lib/ratings-schema'
import { OwnerReplyControl } from './OwnerReplyControl'
import { RatingBreakdown } from './RatingBreakdown'
import { ReviewFilters } from './ReviewFilters'
import { ReviewList } from './ReviewList'
import { StarRating } from './StarRating'

interface Props {
  facilityId: string
  /** Route the panel lives on, and the query parameters that must survive paging and filtering. */
  basePath: string
  baseParams?: Record<string, string>
  filters: ReviewListFilters
  /** Operator administrators only: a reply speaks as the business. */
  canReply: boolean
}

async function loadReviews(
  facilityId: string,
  filters: ReviewListFilters,
): Promise<OperatorReviewPage | null> {
  try {
    return await listOperatorReviews({ facilityId, ...filters })
  } catch (err) {
    if (isFeatureRequiredError(err)) return null
    throw err
  }
}

/** Ratings for one facility: headline numbers for every plan, the rest behind `ratings.insights`. */
export async function RatingsPanel({ facilityId, basePath, baseParams, filters, canReply }: Props) {
  const [t, locale, overview] = await Promise.all([
    getTranslations('ratings'),
    getLocale(),
    getOperatorRatingsOverview(facilityId),
  ])
  const { summary, insights } = overview
  const reviews = overview.locked ? null : await loadReviews(facilityId, filters)
  const unlocked = !overview.locked && insights !== null && reviews !== null
  const filtered = filters.rating !== undefined || filters.withComment === true

  const href = (params: Record<string, string | undefined>) =>
    buildQuery(basePath, { ...baseParams, ...params })
  const pagerHref = (cursor: string) =>
    href({
      rating: filters.rating === undefined ? undefined : String(filters.rating),
      comment: filters.withComment ? '1' : undefined,
      cursor,
    })

  return (
    <div className="pt-col">
      <section className="pt-kpis" aria-label={t('kpiRegion')} data-count="2">
        <StatCard
          index={0}
          icon={Star}
          tone="amber"
          label={t('average.label')}
          hint={t('average.hint')}
          value={
            <>
              {formatRatingAverage(summary.average, locale)} <StarRating value={summary.average} />
            </>
          }
          trend={summary.count === 0 ? t('average.none') : undefined}
        />
        <StatCard
          index={1}
          icon={MessageSquareText}
          tone="blue"
          label={t('count.label')}
          hint={t('count.hint')}
          value={summary.count}
        />
      </section>

      {unlocked ? (
        <RatingBreakdown summary={summary} insights={insights} />
      ) : (
        <LockedFeature
          index={2}
          titleId="ratings-breakdown-locked"
          title={t('locked.breakdown.title')}
          pitch={t('locked.breakdown.pitch')}
        />
      )}

      <Card index={3} labelledBy="ratings-reviews-title">
        <CardHead
          flat
          titleId="ratings-reviews-title"
          title={unlocked ? t('reviews.title') : t('reviews.latest')}
          sub={unlocked ? t('reviews.subtitle') : t('reviews.latestSubtitle')}
        />
        <div className="pt-cbody">
          {unlocked ? <ReviewFilters /> : null}
          {(unlocked ? reviews.items : overview.recent).length === 0 ? (
            <StateBlock
              variant="bare"
              compact
              icon={<MessageSquareText size={22} strokeWidth={1.8} />}
              title={filtered ? t('reviews.noMatchTitle') : t('reviews.emptyTitle')}
              message={filtered ? t('reviews.noMatchMessage') : t('reviews.emptyMessage')}
            />
          ) : (
            <ReviewList
              reviews={unlocked ? reviews.items : overview.recent}
              renderActions={
                unlocked && canReply ? (review) => <OwnerReplyControl review={review} /> : undefined
              }
            />
          )}
          {unlocked && (reviews.nextCursor !== null || filters.cursor) ? (
            <nav className="pt-pager" aria-label={t('reviews.pagerLabel')}>
              {filters.cursor ? (
                <Link
                  href={href({
                    rating: filters.rating === undefined ? undefined : String(filters.rating),
                    comment: filters.withComment ? '1' : undefined,
                  })}
                  className="pt-btn"
                >
                  {t('reviews.newest')}
                </Link>
              ) : (
                <span />
              )}
              {reviews.nextCursor !== null ? (
                <Link href={pagerHref(reviews.nextCursor)} className="pt-btn" rel="next">
                  {t('reviews.older')}
                  <ChevronRight size={16} strokeWidth={1.8} aria-hidden="true" />
                </Link>
              ) : null}
            </nav>
          ) : null}
        </div>
      </Card>

      {unlocked ? null : (
        <LockedFeature
          index={4}
          titleId="ratings-history-locked"
          title={t('locked.history.title')}
          pitch={t('locked.history.pitch')}
        />
      )}
    </div>
  )
}
