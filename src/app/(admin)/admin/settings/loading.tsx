import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { EditorSectionSkeleton, Skeleton } from '@/components/Skeleton'

export default async function Loading() {
  const t = await getTranslations('systemSettings')

  return (
    <PageLoading title={t('title')} description={t('description')}>
      <EditorSectionSkeleton headWidth={220}>
        <Skeleton width="60%" height={14} style={{ display: 'block' }} />
      </EditorSectionSkeleton>
    </PageLoading>
  )
}
