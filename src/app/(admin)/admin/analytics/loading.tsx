import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { Card } from '@/components/portal/Card'
import { Skeleton, CardHeadSkeleton, StatCardSkeleton, TableSkeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('insights.analytics')

  return (
    <PageLoading
      title={t('title')}
      description={t('description')}
      actions={<Skeleton width={260} height={40} radius={12} />}
    >
      <div className="pt-kpis" data-count={3}>
        {[0, 1, 2].map((i) => (
          <StatCardSkeleton key={i} index={i} />
        ))}
      </div>
      <div className="pt-halves">
        <Card>
          <CardHeadSkeleton flat />
          <div className="pt-cbody">
            <Skeleton width="100%" height={250} radius={12} style={{ display: 'block' }} />
          </div>
        </Card>
        <TableSkeleton rows={6} columns={3} />
      </div>
    </PageLoading>
  )
}
