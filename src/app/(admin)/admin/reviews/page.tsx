import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { ChevronRight, MessageSquareText } from 'lucide-react'
import { REVIEW_STATUSES, hasPlatformPermission, type ReviewStatus } from '@spark/types'
import { PageHeader } from '@/components/PageHeader'
import { TariffOperatorFilter } from '@/components/TariffOperatorFilter'
import { ReviewList } from '@/components/ratings/ReviewList'
import { ReviewModerationControl } from '@/components/ratings/ReviewModerationControl'
import { Card } from '@/components/portal/Card'
import { Notice } from '@/components/portal/Notice'
import { StateBlock } from '@/components/portal/StateBlock'
import { Tabs } from '@/components/portal/Tabs'
import { Toolbar } from '@/components/portal/Toolbar'
import { buildQuery, loadPage, requireSession } from '@/lib/dal'
import { listOperatorsAction } from '@/lib/operator-actions'
import { listAdminReviews } from '@/lib/ratings-api'
import { ratingsIdSchema } from '@/lib/ratings-schema'

const REVIEWS_PATH = '/admin/reviews'

const PAGE_SIZE = 25

const STATUS_TABS: ReadonlyArray<ReviewStatus | 'ALL'> = ['ALL', ...REVIEW_STATUSES]

interface PageProps {
  searchParams: Promise<{ status?: string; operatorId?: string; cursor?: string }>
}

function parseStatus(value: string | undefined): ReviewStatus | 'ALL' {
  return STATUS_TABS.find((status) => status === value) ?? 'ALL'
}

function parseId(value: string | undefined): string | undefined {
  const parsed = ratingsIdSchema.safeParse(value)
  return parsed.success ? parsed.data : undefined
}

/** Every rider review on sPark, newest first, with the same Hide/Restore control as a facility's tab. */
export default async function AdminReviewsPage({ searchParams }: PageProps) {
  const session = await requireSession()
  if (!hasPlatformPermission(session.user.role, 'platform:tenant.read')) redirect('/dashboard')
  const canModerate = hasPlatformPermission(session.user.role, 'platform:tenant.write')

  const params = await searchParams
  const status = parseStatus(params.status)
  const operatorId = parseId(params.operatorId)
  const cursor = params.cursor?.trim() || undefined

  const [t, tNav, page, operators] = await Promise.all([
    getTranslations('ratings'),
    getTranslations('nav'),
    loadPage(() => listAdminReviews({ status, operatorId, cursor, limit: PAGE_SIZE }), {
      redirects: { 403: '/dashboard' },
    }),
    listOperatorsAction(),
  ])

  const filters = { status: status === 'ALL' ? undefined : status, operatorId }

  return (
    <div className="pt-page">
      <PageHeader title={tNav('reviewModeration')} description={t('queue.description')} />

      <Tabs
        label={t('queue.statusLabel')}
        items={STATUS_TABS.map((value) => ({
          href: buildQuery(REVIEWS_PATH, {
            ...filters,
            status: value === 'ALL' ? undefined : value,
          }),
          label: t(`queue.status.${value}`),
          active: value === status,
        }))}
      />

      <Toolbar>
        <TariffOperatorFilter
          operators={operators.map((operator) => ({ id: operator.id, name: operator.name }))}
        />
      </Toolbar>

      <Notice tone="info">{t('admin.hiddenNote')}</Notice>

      <Card index={0} label={tNav('reviewModeration')}>
        <div className="pt-cbody pt-stack">
          {page.items.length === 0 ? (
            <StateBlock
              variant="bare"
              compact
              icon={<MessageSquareText size={22} strokeWidth={1.8} />}
              title={t('reviews.emptyTitle')}
              message={t('queue.empty')}
            />
          ) : (
            <ReviewList
              reviews={page.items}
              renderMeta={(review) => (
                <Link
                  className="pt-feed__meta"
                  href={`/admin/facilities/${review.facilityId}?tab=reviews`}
                >
                  {review.facilityName}
                </Link>
              )}
              renderActions={
                canModerate
                  ? (review) => (
                      <ReviewModerationControl
                        reviewId={review.id}
                        initialStatus={review.status}
                        initialReason={review.moderationReason}
                        authorSuspended={review.authorSuspended}
                      />
                    )
                  : undefined
              }
            />
          )}
          {page.nextCursor !== null || cursor ? (
            <nav className="pt-pager" aria-label={t('reviews.pagerLabel')}>
              {cursor ? (
                <Link href={buildQuery(REVIEWS_PATH, filters)} className="pt-btn">
                  {t('reviews.newest')}
                </Link>
              ) : (
                <span />
              )}
              {page.nextCursor !== null ? (
                <Link
                  href={buildQuery(REVIEWS_PATH, { ...filters, cursor: page.nextCursor })}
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
    </div>
  )
}
