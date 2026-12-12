import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/PageHeader'
import { InviteForm } from '@/components/InviteForm'
import { InviteTable } from '@/components/InviteTable'
import { isPlatformRole } from '@spark/types'
import { requireSession } from '@/lib/dal'
import { listInvitesAction } from '@/lib/invite-actions'

export default async function OnboardingPage() {
  const session = await requireSession()
  if (!isPlatformRole(session.user.role)) {
    redirect('/dashboard')
  }

  const t = await getTranslations('onboarding')
  const invites = await listInvitesAction()

  return (
    <div className="pt-page">
      <PageHeader title={t('title')} description={t('description')} />
      <InviteForm />
      <InviteTable items={invites} />
    </div>
  )
}
