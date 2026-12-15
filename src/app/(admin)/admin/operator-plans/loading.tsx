import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { TableSkeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('operatorPlans')

  return (
    <PageLoading title={t('list.title')} description={t('list.description')}>
      <TableSkeleton rows={6} columns={8} />
    </PageLoading>
  )
}
