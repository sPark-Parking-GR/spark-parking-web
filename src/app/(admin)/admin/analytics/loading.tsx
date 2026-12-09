import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { Skeleton } from '@/components/Skeleton'
import { AnalyticsTabSkeleton } from '@/components/admin-analytics/AnalyticsTabSkeleton'

export default async function Loading() {
  const t = await getTranslations('insights.analytics')

  return (
    <PageLoading
      title={t('title')}
      description={t('description')}
      actions={<Skeleton width={260} height={40} radius={12} />}
    >
      <Skeleton width={560} height={40} radius={12} />
      <AnalyticsTabSkeleton />
    </PageLoading>
  )
}
