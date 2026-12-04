import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { Card } from '@/components/portal/Card'
import { CardHeadSkeleton, Skeleton, StatCardSkeleton, TableSkeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('ingestion')

  return (
    <PageLoading title={t('title')} description={t('description')}>
      <Card>
        <CardHeadSkeleton />
        <div className="pt-cbody pt-stack">
          <Skeleton width="100%" height={6} radius={99} style={{ display: 'block' }} />
          <Skeleton width="100%" height={64} radius={14} style={{ display: 'block' }} />
        </div>
      </Card>
      <div className="pt-kpis" data-count={4}>
        {[0, 1, 2, 3].map((i) => (
          <StatCardSkeleton key={i} index={i} />
        ))}
      </div>
      <div className="pt-halves">
        <TableSkeleton rows={2} columns={5} />
        <TableSkeleton rows={7} columns={2} />
      </div>
    </PageLoading>
  )
}
