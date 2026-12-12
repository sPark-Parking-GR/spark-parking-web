'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useTransition } from 'react'
import type { ReactNode } from 'react'
import { Spinner } from '@/components/Spinner'
import { Toolbar } from '@/components/portal/Toolbar'
import { actionLabel } from '@/lib/audit-format'
import { OPERATOR_AUDIT_FILTER_ACTIONS } from '@/lib/operator-analytics-format'

interface Props {
  /** Left out for a personal feed, which is always the caller's own. */
  members?: ReadonlyArray<{ id: string; label: string }>
  facilities: ReadonlyArray<{ id: string; name: string }>
  children?: ReactNode
}

/** Filters held in the URL, like every other list in the portal; a change drops the paging. */
export function AuditFeedFilters({ members, facilities, children }: Props) {
  const t = useTranslations('operatorAnalytics.log.filters')
  const tAudit = useTranslations('insights.audit')
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()

  const setParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams)
    if (value) params.set(key, value)
    else params.delete(key)
    const qs = params.toString()
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }

  const actions = [...OPERATOR_AUDIT_FILTER_ACTIONS].sort((a, b) =>
    actionLabel(tAudit, a).localeCompare(actionLabel(tAudit, b)),
  )

  return (
    <Toolbar>
      {members ? (
        <select
          className="pt-select"
          aria-label={t('member')}
          value={searchParams.get('actorId') ?? ''}
          onChange={(e) => setParam('actorId', e.target.value)}
        >
          <option value="">{t('anyMember')}</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.label}
            </option>
          ))}
        </select>
      ) : null}
      <select
        className="pt-select"
        aria-label={t('action')}
        value={searchParams.get('action') ?? ''}
        onChange={(e) => setParam('action', e.target.value)}
      >
        <option value="">{t('anyAction')}</option>
        {actions.map((action) => (
          <option key={action} value={action}>
            {actionLabel(tAudit, action)}
          </option>
        ))}
      </select>
      <select
        className="pt-select"
        aria-label={t('facility')}
        value={searchParams.get('facilityId') ?? ''}
        onChange={(e) => setParam('facilityId', e.target.value)}
      >
        <option value="">{t('anyFacility')}</option>
        {facilities.map((facility) => (
          <option key={facility.id} value={facility.id}>
            {facility.name}
          </option>
        ))}
      </select>
      <input
        type="date"
        className="pt-input"
        aria-label={t('from')}
        value={searchParams.get('from') ?? ''}
        max={searchParams.get('to') ?? undefined}
        onChange={(e) => setParam('from', e.target.value)}
      />
      <input
        type="date"
        className="pt-input"
        aria-label={t('to')}
        value={searchParams.get('to') ?? ''}
        min={searchParams.get('from') ?? undefined}
        onChange={(e) => setParam('to', e.target.value)}
      />
      {pending ? <Spinner size={15} /> : null}
      {children}
    </Toolbar>
  )
}
