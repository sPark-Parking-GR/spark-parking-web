import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { Card } from '@/components/portal/Card'
import { CardHeadSkeleton, Skeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('ratings')

  return (
    <PageLoading title={t('title')} description={t('description')}>
      <div className="pt-kpis" data-count="2">
        {[0, 1].map((i) => (
          <Card key={i} className="pt-card--pad">
            <div className="pt-sk-stack">
              <Skeleton width="45%" height={14} />
              <Skeleton width="35%" height={28} />
            </div>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeadSkeleton flat />
        <div className="pt-cbody pt-sk-stack">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} width="100%" height={56} radius={12} />
          ))}
        </div>
      </Card>
    </PageLoading>
  )
}
