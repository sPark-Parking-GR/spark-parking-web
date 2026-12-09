import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { supportTags } from '@/components/support-tags'
import { Notice } from '@/components/portal/Notice'
import { TeamInviteForm } from '@/components/TeamInviteForm'
import { TeamMembersTable } from '@/components/TeamMembersTable'
import { TeamInvitesTable } from '@/components/TeamInvitesTable'
import { ApiError, AuthRequiredError } from '@/lib/api'
import { requireSession } from '@/lib/dal'
import { loadAccessOrNull, pickOperatorAccess } from '@/lib/operator-analytics-access'
import { getMyAdminOperatorId, getOperatorMembers, listMemberInvites } from '@/lib/team-api'
import { loadQuotaGate } from '@/lib/plan-headroom'
import { TrialExpiredGate } from '@/components/TrialExpiredGate'
import { UpgradeLink } from '@/components/PlanGate'
import type { TeamMemberInvite, TeamMemberSummary } from '@/lib/team-types'

export default async function TeamPage() {
  const session = await requireSession()
  if (session.user.role !== 'operator_admin') {
    redirect('/dashboard')
  }

  const [t, tActivity] = await Promise.all([
    getTranslations('team'),
    getTranslations('operatorAnalytics'),
  ])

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
        <EmptyState
          title={t('operatorMissing.title')}
          message={t.rich('operatorMissing.message', supportTags())}
        />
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

  const access = pickOperatorAccess((await loadAccessOrNull()) ?? { operators: [] }, operatorId)
  const showActivity =
    access?.visible.includes('teamPerformance') || access?.visible.includes('teamAudit')

  const gate = await loadQuotaGate('staffSeats')
  const hasSeatHeadroom = gate.state === 'open' || gate.state === 'unknown'

  return (
    <div className="pt-page">
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          showActivity ? (
            <Link href="/dashboard/team/activity" className="pt-btn pt-btn--sm">
              {tActivity('title')}
            </Link>
          ) : undefined
        }
      />
      <Notice tone="info">{t('explainer')}</Notice>

      {gate.state === 'trial_expired' ? (
        <TrialExpiredGate role={session.user.role} />
      ) : gate.state === 'feature_missing' ? (
        <Notice tone="warn" role="status" title={t('featureMissing.title')}>
          <span className="pt-cluster">
            <span>{t('featureMissing.message')}</span>
            <UpgradeLink label={t('upgradeCta')} />
          </span>
        </Notice>
      ) : (
        <TeamInviteForm hasSeatHeadroom={hasSeatHeadroom} />
      )}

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
