import { useTranslations } from 'next-intl'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { ChangeMemberRoleButton } from './ChangeMemberRoleButton'
import { RemoveMemberButton } from './RemoveMemberButton'
import type { OperatorMemberSummary, OperatorStatus } from '@/lib/operator-actions'
import type { OperatorMemberRole } from '@/lib/operator-member-actions'

interface Props {
  operatorId: string
  operatorStatus: OperatorStatus
  members: OperatorMemberSummary[]
  canGrantRoles: boolean
  currentUserId: string
}

export function OperatorMembersTable({
  operatorId,
  operatorStatus,
  members,
  canGrantRoles,
  currentUserId,
}: Props) {
  const t = useTranslations('onboarding.detail.members')
  const tRole = useTranslations('onboarding.detail.members.roleOptions')
  const format = useDashboardFormatters()
  const adminCount = members.filter((m) => m.role === 'ADMIN').length

  return (
    <table className="pt-tbl pt-tbl--stack">
      <thead>
        <tr>
          <th scope="col">{t('email')}</th>
          <th scope="col">{t('role')}</th>
          <th scope="col" className="pt-r">
            {t('joined')}
          </th>
          <th scope="col" className="pt-c-actions">
            <span className="pt-sr">{t('actions')}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {members.map((member) => {
          const isSelf = member.userId === currentUserId
          const isSoleAdmin =
            operatorStatus === 'VERIFIED' && member.role === 'ADMIN' && adminCount === 1

          return (
            <tr key={member.userId}>
              <td className="pt-wrap">{member.email}</td>
              <td data-label={t('role')} className="pt-muted">
                {tRole(member.role)}
              </td>
              <td data-label={t('joined')} className="pt-r pt-muted">
                {format.dateTime(new Date(member.createdAt), {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </td>
              <td className="pt-c-actions">
                {!canGrantRoles ? (
                  <span className="pt-dim">—</span>
                ) : isSelf ? (
                  <span className="pt-dim">{t('selfNote')}</span>
                ) : isSoleAdmin ? (
                  <span className="pt-dim">{t('soleAdminNote')}</span>
                ) : (
                  <div className="pt-cluster">
                    <ChangeMemberRoleButton
                      operatorId={operatorId}
                      userId={member.userId}
                      email={member.email}
                      currentRole={member.role as OperatorMemberRole}
                    />
                    <RemoveMemberButton
                      operatorId={operatorId}
                      userId={member.userId}
                      email={member.email}
                    />
                  </div>
                )}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
