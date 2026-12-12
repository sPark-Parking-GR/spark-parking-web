import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { ProfileSkeleton } from '@/components/profile/ProfileSkeleton'

export default async function Loading() {
  const t = await getTranslations('profile')

  return (
    <PageLoading title={t('title')} description={t('description')}>
      <ProfileSkeleton />
    </PageLoading>
  )
}
