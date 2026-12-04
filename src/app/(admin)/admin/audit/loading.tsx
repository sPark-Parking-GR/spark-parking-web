import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { Toolbar } from '@/components/portal/Toolbar'
import { ListSkeleton, Skeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('insights.audit')

  return (
    <PageLoading title={t('title')} description={t('description')}>
      <Toolbar>
        <Skeleton width={280} height={40} radius={12} />
        <Skeleton width={150} height={40} radius={12} />
      </Toolbar>
      <div className="pt-card">
        <ListSkeleton rows={8} />
      </div>
    </PageLoading>
  )
}
