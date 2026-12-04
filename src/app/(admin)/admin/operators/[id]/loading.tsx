import { getTranslations } from 'next-intl/server'
import { DetailSkeleton } from '@/components/portal/DetailSkeleton'
import { PageLoading } from '@/components/portal/PageLoading'

export default async function Loading() {
  const t = await getTranslations('onboarding.detail')

  return (
    <PageLoading
      title={t('title')}
      crumbs={[{ label: t('crumb'), href: '/admin/operators' }, { label: t('title') }]}
    >
      <DetailSkeleton sections={3} facts={6} />
    </PageLoading>
  )
}
