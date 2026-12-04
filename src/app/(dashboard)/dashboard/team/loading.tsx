import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { EditorSectionSkeleton, FieldSkeleton, TableSkeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('team')
  return (
    <PageLoading title={t('title')} description={t('description')}>
      <EditorSectionSkeleton headWidth={140}>
        <div className="pt-grid2">
          <FieldSkeleton />
          <FieldSkeleton />
        </div>
      </EditorSectionSkeleton>
      <TableSkeleton rows={4} columns={5} />
      <TableSkeleton rows={2} columns={5} />
    </PageLoading>
  )
}
