'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Eye, EyeOff, ParkingSquare, Trash2 } from 'lucide-react'
import type { UserRole } from '@spark/types'
import { ActivePill, KindPill, PublishedPill } from './FacilityStatusPills'
import { Spinner } from './Spinner'
import { Card, CardHead } from './portal/Card'
import { ConfirmDialog } from './portal/ConfirmDialog'
import { KeyValueGrid } from './portal/KeyValueGrid'
import { Notice } from './portal/Notice'
import { useToast } from './portal/Toast'
import { useConfirmAction } from './portal/useConfirmAction'
import { bulkFacilityAction } from '@/lib/facility-actions'
import { usePersistentSelection } from '@/lib/use-persistent-selection'
import type { AdminFacilityListItem, BulkFacilityAction } from '@/lib/api'

const SELECTION_KEY = 'facilities:card-selection'

interface Props {
  items: AdminFacilityListItem[]
  role: UserRole
}

export function FacilityCardGrid({ items, role }: Props) {
  const t = useTranslations('facilities')
  const router = useRouter()
  const { show } = useToast()
  const canBulkAct = role === 'operator_admin'

  const [selected, setSelected] = usePersistentSelection(SELECTION_KEY)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [deleteIds, setDeleteIds] = useState<string[]>([])

  const selectedIds = Array.from(selected)

  const toggle = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }

  const afterBulk = () => {
    setSelected(new Set())
    router.refresh()
  }

  const remove = useConfirmAction({
    successMessage: t('toast.delete', { count: deleteIds.length }),
    onSuccess: afterBulk,
    run: async () => {
      const res = await bulkFacilityAction('delete', deleteIds)
      return res.ok ? { ok: true } : { ok: false, error: res.detail ?? t(res.errorKey) }
    },
  })

  const execute = (action: BulkFacilityAction, ids: string[]) => {
    setError(null)
    startTransition(async () => {
      const res = await bulkFacilityAction(action, ids)
      if (!res.ok) {
        setError(res.detail ?? t(res.errorKey))
        return
      }
      show(t(`toast.${action}`, { count: ids.length }))
      afterBulk()
    })
  }

  const run = (action: BulkFacilityAction, ids: string[]) => {
    if (ids.length === 0) return
    if (action === 'delete') {
      setDeleteIds(ids)
      remove.openDialog()
      return
    }
    execute(action, ids)
  }

  return (
    <>
      {error ? (
        <Notice tone="bad" role="alert">
          {error}
        </Notice>
      ) : null}

      {canBulkAct && selected.size > 0 ? (
        <div className="pt-bulk" role="toolbar" aria-label={t('table.bulkActionsLabel')}>
          <span className="pt-bulk__count" role="status">
            {t('table.selectedCount', { count: selected.size })}
            {pending ? <Spinner size={14} /> : null}
          </span>
          <div className="pt-bulk__actions">
            <button
              type="button"
              className="pt-btn pt-btn--sm"
              disabled={pending}
              onClick={() => run('publish', selectedIds)}
            >
              <Eye size={15} strokeWidth={1.8} aria-hidden="true" />
              {t('actions.publish')}
            </button>
            <button
              type="button"
              className="pt-btn pt-btn--sm"
              disabled={pending}
              onClick={() => run('unpublish', selectedIds)}
            >
              <EyeOff size={15} strokeWidth={1.8} aria-hidden="true" />
              {t('actions.unpublish')}
            </button>
            <button
              type="button"
              className="pt-btn pt-btn--danger-soft pt-btn--sm"
              disabled={pending}
              onClick={() => run('delete', selectedIds)}
            >
              <Trash2 size={15} strokeWidth={1.8} aria-hidden="true" />
              {t('actions.delete')}
            </button>
          </div>
          <button
            type="button"
            className="pt-btn pt-btn--quiet pt-btn--sm pt-bulk__clear"
            onClick={() => setSelected(new Set())}
          >
            {t('actions.clear')}
          </button>
        </div>
      ) : null}

      <div className="pt-cards">
        {items.map((item, index) => (
          <Card
            key={item.id}
            as="article"
            index={index}
            className="pt-card--hover pt-card--clip"
            labelledBy={`facility-${item.id}`}
          >
            <CardHead
              titleId={`facility-${item.id}`}
              icon={<ParkingSquare size={20} strokeWidth={1.8} />}
              tone="blue"
              title={
                <Link href={`/dashboard/facilities/${item.id}`} className="pt-cardlink">
                  {item.name}
                </Link>
              }
              sub={item.address}
              level={3}
              actions={
                canBulkAct ? (
                  <label
                    className="pt-check"
                    aria-label={t('table.selectOne', { name: item.name })}
                  >
                    <input
                      type="checkbox"
                      checked={selected.has(item.id)}
                      onChange={() => toggle(item.id)}
                    />
                  </label>
                ) : undefined
              }
            />
            <div className="pt-cbody pt-stack">
              <div className="pt-cluster">
                <ActivePill active={item.isActive} size="sm" />
                <PublishedPill published={item.isPublished} size="sm" />
                <KindPill kind={item.kind} size="sm" />
              </div>
              <KeyValueGrid
                columns={2}
                items={[
                  { label: t('stats.totalSpots'), value: item.totalCapacity },
                  { label: t('stats.onlineQuota'), value: item.onlineQuota },
                ]}
              />
            </div>
          </Card>
        ))}
      </div>

      <ConfirmDialog
        {...remove.dialogProps}
        title={t('confirm.deleteTitle')}
        text={t('confirm.deleteBody', { count: deleteIds.length })}
        cancelLabel={t('actions.cancel')}
        confirmLabel={t('actions.delete')}
        pendingLabel={t('confirm.working')}
        tone="danger"
      />
    </>
  )
}
