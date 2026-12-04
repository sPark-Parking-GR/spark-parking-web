import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { Toolbar } from '@/components/portal/Toolbar'
import { Skeleton, TableSkeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('bookings')

  return (
    <PageLoading title={t('title')} description={t('description')}>
      <div className="pt-cluster" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} width={84} height={32} radius={999} />
        ))}
      </div>
      <Toolbar>
        <Skeleton width={280} height={40} radius={12} />
        <Skeleton width={200} height={40} radius={12} />
      </Toolbar>
      <TableSkeleton rows={8} columns={7} />
    </PageLoading>
  )
}
