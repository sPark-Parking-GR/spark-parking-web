import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { TableSkeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('adminLifecycle.approvals')

  return (
    <PageLoading title={t('title')} description={t('description')}>
      <TableSkeleton rows={4} columns={6} />
    </PageLoading>
  )
}
