import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { EditorSectionSkeleton, FieldSkeleton, TableSkeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('onboarding')
  return (
    <PageLoading title={t('title')} description={t('description')}>
      <EditorSectionSkeleton headWidth={110}>
        <div className="pt-grid2">
          <FieldSkeleton />
        </div>
      </EditorSectionSkeleton>
      <TableSkeleton rows={6} columns={6} />
    </PageLoading>
  )
}
