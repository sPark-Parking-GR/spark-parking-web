import { getTranslations } from 'next-intl/server'
import { AnalyticsTabSkeleton } from '@/components/admin-analytics/AnalyticsTabSkeleton'
import { PageLoading } from '@/components/portal/PageLoading'

export default async function Loading() {
  const t = await getTranslations('operatorAnalytics')
  return (
    <PageLoading title={t('title')} description={t('description')}>
      <AnalyticsTabSkeleton />
    </PageLoading>
  )
}
