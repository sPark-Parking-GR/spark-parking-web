import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { Notice } from '@/components/portal/Notice'
import { TeamInviteForm } from '@/components/TeamInviteForm'
import { TeamMembersTable } from '@/components/TeamMembersTable'
import { TeamInvitesTable } from '@/components/TeamInvitesTable'
import { ApiError, AuthRequiredError } from '@/lib/api'
import { requireSession } from '@/lib/dal'
import { getMyAdminOperatorId, getOperatorMembers, listMemberInvites } from '@/lib/team-api'
import { hasHeadroomFor } from '@/lib/plan-headroom'
import type { TeamMemberInvite, TeamMemberSummary } from '@/lib/team-types'

export default async function TeamPage() {
  const session = await requireSession()
  if (session.user.role !== 'operator_admin') {
    redirect('/dashboard')
  }

  const t = await getTranslations('team')

  let invites: TeamMemberInvite[] = []
  try {
    invites = await listMemberInvites()
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 403) redirect('/login?error=restricted')
    // A load failure here is non-fatal — the invites list is secondary to the member
    // table below, so the page still renders with an empty pending-invites section.
  }

  let operatorId: string | null
  try {
    operatorId = await getMyAdminOperatorId()
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 403) redirect('/login?error=restricted')
    throw err
  }

  if (!operatorId) {
    return (
      <div className="pt-page">
        <PageHeader title={t('title')} description={t('description')} />
        <EmptyState title={t('operatorMissing.title')} message={t('operatorMissing.message')} />
      </div>
    )
  }

  let members: TeamMemberSummary[] = []
  try {
    members = await getOperatorMembers(operatorId)
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && (err.status === 403 || err.status === 404)) {
      redirect('/login?error=restricted')
    }
    throw err
  }

  const hasSeatHeadroom = await hasHeadroomFor('staffSeats')

  return (
    <div className="pt-page">
      <PageHeader title={t('title')} description={t('description')} />
      <Notice tone="info">{t('explainer')}</Notice>

      <TeamInviteForm hasSeatHeadroom={hasSeatHeadroom} />

      <TeamMembersTable
        operatorId={operatorId}
        members={members}
        currentUserId={session.user.id}
        canInvite={hasSeatHeadroom}
      />

      <TeamInvitesTable items={invites} canInvite={hasSeatHeadroom} />
    </div>
  )
}
