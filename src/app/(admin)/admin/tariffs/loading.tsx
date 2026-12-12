import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { Toolbar } from '@/components/portal/Toolbar'
import { Skeleton, TableSkeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('tariffs')

  return (
    <PageLoading title={t('list.title')} description={t('list.description')}>
      <Toolbar>
        <Skeleton width={280} height={40} radius={12} />
        <Skeleton width={180} height={40} radius={12} />
      </Toolbar>
      <TableSkeleton rows={8} columns={7} />
    </PageLoading>
  )
}
