import { getTranslations } from 'next-intl/server'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { Users } from 'lucide-react'
import { ORG_PERMISSIONS, isStaffGrantableScope } from '@spark/types'
import { TeamChangeRoleButton } from './TeamChangeRoleButton'
import { TeamMemberScopesButton } from './TeamMemberScopesButton'
import { TeamRemoveMemberButton } from './TeamRemoveMemberButton'
import { DataTable } from './portal/DataTable'
import { FocusTargetButton } from './portal/FocusTargetButton'
import { StatusPill } from './portal/StatusPill'
import { TEAM_INVITE_EMAIL_ID } from '@/lib/invite-field-ids'
import type { TeamMemberSummary } from '@/lib/team-types'

interface Props {
  operatorId: string
  members: TeamMemberSummary[]
  currentUserId: string
  /** Whether the invite form on the page can send one; it is locked when no seat is left. */
  canInvite: boolean
}

const ROLE_TONE: Record<TeamMemberSummary['role'], 'pri' | 'violet'> = {
  ADMIN: 'pri',
  STAFF: 'violet',
}

// The denominator a staff member is actually measured against. ORG_PERMISSIONS.length would
// count the scopes no staff-reachable route honours, so a fully-privileged attendant would
// read as "5 of 10" and look half-configured for ever.
const TOTAL_SCOPES = ORG_PERMISSIONS.filter(isStaffGrantableScope).length

export async function TeamMembersTable({ operatorId, members, currentUserId, canInvite }: Props) {
  const t = await getTranslations('team')
  const tRole = await getTranslations('team.roleOptions')
  const format = await getDashboardFormatters()
  const adminCount = members.filter((m) => m.role === 'ADMIN').length

  return (
    <DataTable
      id="team-members"
      title={t('members.title')}
      icon={<Users size={20} strokeWidth={1.8} />}
      tone="blue"
      rows={members}
      rowKey={(member) => member.userId}
      empty={{
        icon: <Users size={26} strokeWidth={1.8} />,
        title: t('empty.title'),
        message: t('empty.message'),
        action: canInvite ? (
          <FocusTargetButton targetId={TEAM_INVITE_EMAIL_ID}>
            {t('invites.emptyAction')}
          </FocusTargetButton>
        ) : undefined,
      }}
      sort={{ default: { key: 'joined', dir: 'asc' } }}
      columns={[
        {
          id: 'email',
          header: t('table.email'),
          kind: 'primary',
          cell: (m) => m.email,
          sort: { value: (m) => m.email },
        },
        {
          id: 'role',
          header: t('table.role'),
          cell: (m) => <StatusPill tone={ROLE_TONE[m.role]}>{tRole(m.role)}</StatusPill>,
          sort: { value: (m) => tRole(m.role) },
        },
        {
          id: 'scopes',
          header: t('table.scopes'),
          sort: { value: (m) => (m.role === 'ADMIN' ? TOTAL_SCOPES : m.scopes.length) },
          cell: (m) =>
            m.role === 'ADMIN' ? (
              <>
                {t('scopesSummary.fullAccess')}
                <span className="pt-cell-sub">{t('scopesSummary.adminHint')}</span>
              </>
            ) : (
              <span className="pt-muted">
                {t('scopesSummary.count', { count: m.scopes.length, total: TOTAL_SCOPES })}
              </span>
            ),
        },
        {
          id: 'joined',
          header: t('table.joined'),
          kind: 'date',
          className: 'pt-muted',
          sort: { value: (m) => new Date(m.createdAt).getTime(), firstDir: 'desc' },
          cell: (m) =>
            format.dateTime(new Date(m.createdAt), {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            }),
        },
        {
          id: 'actions',
          header: t('table.actions'),
          kind: 'actions',
          cell: (m) => {
            if (m.userId === currentUserId) return <span className="pt-dim">{t('selfNote')}</span>
            if (m.role === 'ADMIN' && adminCount === 1) {
              return <span className="pt-dim">{t('soleAdminNote')}</span>
            }
            return (
              <>
                {m.role === 'STAFF' ? (
                  <TeamMemberScopesButton
                    operatorId={operatorId}
                    userId={m.userId}
                    email={m.email}
                    scopes={m.scopes}
                  />
                ) : null}
                <TeamChangeRoleButton
                  operatorId={operatorId}
                  userId={m.userId}
                  email={m.email}
                  currentRole={m.role}
                />
                <TeamRemoveMemberButton operatorId={operatorId} userId={m.userId} email={m.email} />
              </>
            )
          },
        },
      ]}
    />
  )
}
