import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { Skeleton, TableSkeleton } from '@/components/Skeleton'
import { Toolbar } from '@/components/portal/Toolbar'

export default async function Loading() {
  const t = await getTranslations('operatorPlans')

  return (
    <PageLoading title={t('list.title')} description={t('list.description')}>
      <Toolbar count={<Skeleton width={70} height={13} />} />
      <TableSkeleton rows={6} columns={8} />
    </PageLoading>
  )
}
