import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { Toolbar } from '@/components/portal/Toolbar'
import { Skeleton, StatCardSkeleton, TableSkeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('onboarding')

  return (
    <PageLoading title={t('operators.title')} description={t('operators.description')}>
      <div className="pt-kpis" data-count={4}>
        {[0, 1, 2, 3].map((i) => (
          <StatCardSkeleton key={i} index={i} />
        ))}
      </div>
      <Toolbar>
        <Skeleton width={280} height={40} radius={12} />
        <Skeleton width={150} height={40} radius={12} />
      </Toolbar>
      <TableSkeleton rows={6} columns={6} />
    </PageLoading>
  )
}
