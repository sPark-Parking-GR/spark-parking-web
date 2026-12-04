import { getTranslations } from 'next-intl/server'
import { Card } from '@/components/portal/Card'
import { PageLoading } from '@/components/portal/PageLoading'
import { CardHeadSkeleton, ListSkeleton, StatCardSkeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('businessInsights')

  return (
    <PageLoading title={t('title')} description={t('description')}>
      <Card>
        <CardHeadSkeleton flat />
      </Card>
      <div className="pt-kpis" data-count="5">
        {[0, 1, 2, 3, 4].map((i) => (
          <StatCardSkeleton key={i} index={i} />
        ))}
      </div>
      <Card>
        <CardHeadSkeleton flat />
        <div className="pt-cbody">
          <ListSkeleton rows={3} />
        </div>
      </Card>
    </PageLoading>
  )
}
