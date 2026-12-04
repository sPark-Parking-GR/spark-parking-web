'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { ShieldCheck, Users } from 'lucide-react'
import { Modal } from './Modal'
import { Spinner } from './Spinner'
import { Card, CardHead } from './portal/Card'
import { Notice } from './portal/Notice'
import { StateBlock } from './portal/StateBlock'
import { StatusPill } from './portal/StatusPill'
import { updateFacilityManagersAction } from '@/lib/facility-actions'
import { updateTariffPlanManagersAction } from '@/lib/tariff-actions'
import type { ManagersActionResult, ManagersResponse } from '@/lib/api'

const SYSTEM_BACKFILL = 'system:backfill'

interface Props {
  kind: 'facility' | 'tariffPlan'
  resourceId: string
  namespace: 'facilities' | 'tariffs'
  initial: ManagersResponse
  currentUserId: string
  isPlatformAdmin?: boolean
}

function saveManagers(
  kind: Props['kind'],
  resourceId: string,
  userIds: string[],
): Promise<ManagersActionResult> {
  return kind === 'facility'
    ? updateFacilityManagersAction(resourceId, userIds)
    : updateTariffPlanManagersAction(resourceId, userIds)
}

export function ManagersPanel({
  kind,
  resourceId,
  namespace,
  initial,
  currentUserId,
  isPlatformAdmin = false,
}: Props) {
  const t = useTranslations(namespace)
  const tRole = useTranslations('onboarding.detail.members.roleOptions')
  const tMembers = useTranslations('onboarding.detail.members')
  const router = useRouter()
  const format = useDashboardFormatters()

  const [managers, setManagers] = useState(initial.managers)
  const candidates = initial.candidates
  const candidateIds = useMemo(() => new Set(candidates.map((c) => c.userId)), [candidates])

  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(initial.managers.filter((m) => candidateIds.has(m.userId)).map((m) => m.userId)),
  )
  const [confirmSelfRemoval, setConfirmSelfRemoval] = useState(false)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const nameByUserId = useMemo(() => {
    const map = new Map<string, string>()
    for (const c of candidates) map.set(c.userId, c.displayName ?? c.email)
    for (const m of managers) map.set(m.userId, m.displayName ?? m.email)
    return map
  }, [candidates, managers])

  function assignedMeta(manager: ManagersResponse['managers'][number]): string {
    const date = format.dateTime(new Date(manager.assignedAt), {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
    if (manager.assignedBy === SYSTEM_BACKFILL) return t('managers.assignedBySystem', { date })
    if (manager.assignedBy === currentUserId) return t('managers.assignedByYou', { date })
    const name = nameByUserId.get(manager.assignedBy)
    return name
      ? t('managers.assignedByName', { date, name })
      : t('managers.assignedByUnknown', { date })
  }

  function openModal() {
    setSelected(new Set(managers.filter((m) => candidateIds.has(m.userId)).map((m) => m.userId)))
    setError(null)
    setConfirmSelfRemoval(false)
    setOpen(true)
  }

  function toggle(userId: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(userId)) next.delete(userId)
      else next.add(userId)
      return next
    })
  }

  const removesSelf =
    !isPlatformAdmin &&
    managers.some((m) => m.userId === currentUserId) &&
    !selected.has(currentUserId)

  function requestSave() {
    if (removesSelf && !confirmSelfRemoval) {
      setConfirmSelfRemoval(true)
      return
    }
    setError(null)
    startTransition(async () => {
      const res = await saveManagers(kind, resourceId, Array.from(selected))
      if (!res.ok) {
        setError(res.detail ?? t(res.errorKey))
        setConfirmSelfRemoval(false)
        return
      }
      setManagers(res.data.managers)
      setOpen(false)
      setConfirmSelfRemoval(false)
      router.refresh()
    })
  }

  return (
    <Card labelledBy="managers-title">
      <CardHead
        titleId="managers-title"
        icon={<Users size={20} strokeWidth={1.8} />}
        tone="cyan"
        title={t('managers.heading')}
        sub={t('managers.description')}
        actions={
          <button type="button" className="pt-btn pt-btn--sm" onClick={openModal}>
            {t('managers.manageButton')}
          </button>
        }
      />

      {managers.length === 0 ? (
        <StateBlock
          icon={<Users size={26} strokeWidth={1.8} />}
          title={t('managers.emptyTitle')}
          message={t('managers.emptyState')}
          compact
        />
      ) : (
        <div className="pt-tblwrap">
          <table className="pt-tbl pt-tbl--stack">
            <thead>
              <tr>
                <th scope="col">{t('managers.columnMember')}</th>
                <th scope="col">{t('managers.columnRole')}</th>
                <th scope="col">{t('managers.columnAssigned')}</th>
              </tr>
            </thead>
            <tbody>
              {managers.map((manager) => (
                <tr key={manager.userId}>
                  <td className="pt-wrap">
                    <div className="pt-ref">{manager.displayName ?? manager.email}</div>
                    {manager.displayName ? (
                      <span className="pt-cell-sub">{manager.email}</span>
                    ) : null}
                    {manager.userId === currentUserId ? (
                      <span className="pt-cell-sub">{tMembers('selfNote')}</span>
                    ) : null}
                  </td>
                  <td data-label={t('managers.columnRole')}>
                    {manager.memberRole ? (
                      <StatusPill tone="violet">{tRole(manager.memberRole)}</StatusPill>
                    ) : (
                      <StatusPill tone="neutral">{t('managers.notAMember')}</StatusPill>
                    )}
                  </td>
                  <td data-label={t('managers.columnAssigned')} className="pt-wrap pt-muted">
                    {assignedMeta(manager)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open && !confirmSelfRemoval}
        onClose={() => setOpen(false)}
        title={t('managers.modalTitle')}
        wide
      >
        <p className="pt-modal__text">{t('managers.modalDescription')}</p>

        <div className="pt-stack">
          {error ? (
            <Notice tone="bad" role="alert">
              {error}
            </Notice>
          ) : null}

          {candidates.length === 0 ? (
            <p className="pt-muted">{t('managers.noCandidates')}</p>
          ) : (
            <ul className="pt-list">
              {candidates.map((candidate) => (
                <li key={candidate.userId}>
                  <label className="pt-check pt-grow">
                    <input
                      type="checkbox"
                      checked={selected.has(candidate.userId)}
                      onChange={() => toggle(candidate.userId)}
                      disabled={pending}
                    />
                    <span className="pt-grow">
                      <span className="pt-list__title">
                        {candidate.displayName ?? candidate.email}
                      </span>
                      {candidate.displayName ? (
                        <span className="pt-list__sub">{candidate.email}</span>
                      ) : null}
                    </span>
                  </label>
                  <StatusPill tone="violet" size="sm">
                    {tRole(candidate.memberRole)}
                  </StatusPill>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="pt-modal__foot">
          <button
            type="button"
            className="pt-btn"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            {t('managers.cancel')}
          </button>
          <button
            type="button"
            className="pt-btn pt-btn--pri"
            disabled={pending || candidates.length === 0}
            aria-busy={pending ? true : undefined}
            onClick={requestSave}
          >
            {pending ? (
              <>
                <Spinner size={15} />
                {t('managers.saving')}
              </>
            ) : (
              t('managers.saveButton')
            )}
          </button>
        </div>
      </Modal>

      <Modal
        open={open && confirmSelfRemoval}
        onClose={() => setConfirmSelfRemoval(false)}
        title={t('managers.selfRemoveTitle')}
      >
        <div className="pt-stack">
          <Notice tone="warn" role="alert">
            {t('managers.selfRemoveBody')}
          </Notice>

          {error ? (
            <Notice tone="bad" role="alert">
              {error}
            </Notice>
          ) : null}
        </div>

        <div className="pt-modal__foot">
          <button
            type="button"
            className="pt-btn"
            onClick={() => setConfirmSelfRemoval(false)}
            disabled={pending}
          >
            {t('managers.selfRemoveBack')}
          </button>
          <button
            type="button"
            className="pt-btn pt-btn--danger"
            disabled={pending}
            aria-busy={pending ? true : undefined}
            onClick={requestSave}
          >
            {pending ? (
              <>
                <Spinner size={15} />
                {t('managers.saving')}
              </>
            ) : (
              <>
                <ShieldCheck size={15} strokeWidth={1.8} aria-hidden="true" />
                {t('managers.selfRemoveConfirm')}
              </>
            )}
          </button>
        </div>
      </Modal>
    </Card>
  )
}
