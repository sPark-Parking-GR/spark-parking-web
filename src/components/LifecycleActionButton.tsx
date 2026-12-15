'use client'

import { useEffect, useId, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Modal } from './Modal'
import { Spinner } from './Spinner'
import { ImpactPreviewPanel } from './ImpactPreviewPanel'
import { Notice } from './portal/Notice'
import { TextareaField } from './portal/TextareaField'
import {
  archiveResourceAction,
  getImpactPreviewAction,
  purgeResourceAction,
  restoreResourceAction,
  tombstoneResourceAction,
} from '@/lib/lifecycle-actions'
import type { LifecycleImpactPreview, LifecycleResourceType } from '@/lib/lifecycle-api'

export type LifecycleActionKind = 'archive' | 'restore' | 'tombstone' | 'purge'

interface Props {
  resourceType: LifecycleResourceType
  resourceId: string
  resourceLabel: string
  action: LifecycleActionKind
  triggerClassName?: string
  icon?: ReactNode
  iconOnly?: boolean
  size?: 'sm' | 'md'
}

const ICON_TRIGGER_CLASS: Record<LifecycleActionKind, string> = {
  archive: 'pt-ibtn pt-ibtn--warn',
  restore: 'pt-ibtn',
  tombstone: 'pt-ibtn pt-ibtn--bad',
  purge: 'pt-ibtn pt-ibtn--bad',
}

const TRIGGER_TONE_CLASS: Record<LifecycleActionKind, string> = {
  archive: ' pt-btn--warn-soft',
  restore: '',
  tombstone: ' pt-btn--danger-soft',
  purge: ' pt-btn--danger-soft',
}

const REASON_REQUIRED: Record<LifecycleActionKind, boolean> = {
  archive: true,
  restore: false,
  tombstone: true,
  purge: true,
}

const CONFIRM_CLASS: Record<LifecycleActionKind, string> = {
  archive: 'pt-btn pt-btn--danger',
  restore: 'pt-btn pt-btn--pri',
  tombstone: 'pt-btn pt-btn--danger',
  purge: 'pt-btn pt-btn--danger',
}

// Restore is deliberately not gated on an impact preview — it is a reversal, not a
// destruction, and the API exposes no /impact?action=restore variant. Its own conflicts
// (operator facility cap, default-plan slot) surface as a 409 from the restore call itself.
const HAS_IMPACT_PREVIEW: Record<LifecycleActionKind, boolean> = {
  archive: true,
  restore: false,
  tombstone: true,
  purge: true,
}

export function LifecycleActionButton({
  resourceType,
  resourceId,
  resourceLabel,
  action,
  triggerClassName,
  icon,
  iconOnly,
  size = 'sm',
}: Props) {
  const t = useTranslations('adminLifecycle')
  const reasonId = useId()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [preview, setPreview] = useState<LifecycleImpactPreview | null>(null)
  const [previewError, setPreviewError] = useState(false)
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [reason, setReason] = useState('')
  const [acknowledged, setAcknowledged] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pendingApproval, setPendingApproval] = useState(false)
  const [pending, startTransition] = useTransition()

  const showPreview = HAS_IMPACT_PREVIEW[action]

  useEffect(() => {
    if (!open) return
    setPreview(null)
    setPreviewError(false)
    setAcknowledged(false)
    setReason('')
    setError(null)
    setPendingApproval(false)

    if (!showPreview) return
    setLoadingPreview(true)
    getImpactPreviewAction(resourceType, resourceId, action as 'archive' | 'tombstone' | 'purge')
      .then((res) => {
        if (res.ok) setPreview(res.data)
        else setPreviewError(true)
      })
      .catch(() => setPreviewError(true))
      .finally(() => setLoadingPreview(false))
  }, [open, resourceType, resourceId, action, showPreview])

  const reasonRequired = REASON_REQUIRED[action]
  const reasonInvalid = reasonRequired && reason.trim().length === 0
  const hasBlockers = Boolean(preview && preview.blockers.length > 0)
  const needsAcknowledgement = Boolean(
    preview?.requiresForce && (preview?.warnings.length ?? 0) > 0,
  )
  const confirmDisabled =
    pending ||
    reasonInvalid ||
    (showPreview &&
      (loadingPreview || previewError || hasBlockers || (needsAcknowledgement && !acknowledged)))

  const submit = () => {
    setError(null)
    startTransition(async () => {
      const trimmedReason = reason.trim()

      if (action === 'purge') {
        const result = await purgeResourceAction(resourceType, resourceId, trimmedReason)
        if (!result.ok) {
          setError(result.detail ?? t(result.errorKey))
          return
        }
        setPendingApproval(true)
        router.refresh()
        return
      }

      const result =
        action === 'archive'
          ? await archiveResourceAction(resourceType, resourceId, trimmedReason)
          : action === 'restore'
            ? await restoreResourceAction(resourceType, resourceId, trimmedReason || undefined)
            : await tombstoneResourceAction(resourceType, resourceId, trimmedReason)

      if (!result.ok) {
        setError(result.detail ?? t(result.errorKey))
        return
      }
      setOpen(false)
      router.refresh()
    })
  }

  return (
    <>
      {iconOnly && icon ? (
        <button
          type="button"
          className={triggerClassName ?? ICON_TRIGGER_CLASS[action]}
          onClick={() => setOpen(true)}
          aria-label={t(`action.${action}.trigger`)}
          data-tooltip={t(`action.${action}.trigger`)}
          data-tooltip-pos="bottom"
        >
          {icon}
        </button>
      ) : (
        <button
          type="button"
          className={
            triggerClassName ??
            `pt-btn${size === 'sm' ? ' pt-btn--sm' : ''}${TRIGGER_TONE_CLASS[action]}`
          }
          onClick={() => setOpen(true)}
        >
          {icon}
          {t(`action.${action}.trigger`)}
        </button>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t(`action.${action}.modalTitle`, { resource: resourceLabel })}
      >
        {pendingApproval ? (
          <>
            <Notice tone="good" role="status">
              {t('action.purge.pendingApproval')}
            </Notice>
            <div className="pt-modal__foot">
              <button type="button" className="pt-btn" onClick={() => setOpen(false)}>
                {t('close')}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="pt-stack">
              {showPreview ? (
                <ImpactPreviewPanel
                  loading={loadingPreview}
                  error={previewError}
                  preview={preview}
                  acknowledged={acknowledged}
                  onAcknowledgeChange={setAcknowledged}
                />
              ) : null}

              <TextareaField
                id={reasonId}
                label={reasonRequired ? t('reasonLabel') : t('reasonOptionalLabel')}
                required={reasonRequired}
                value={reason}
                onChange={setReason}
                placeholder={t('reasonPlaceholder')}
                disabled={pending}
                invalid={reasonInvalid}
                invalidMessage={t('validation.reasonRequired')}
              />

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
                onClick={() => setOpen(false)}
                disabled={pending}
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                className={CONFIRM_CLASS[action]}
                disabled={confirmDisabled}
                aria-busy={pending}
                onClick={submit}
              >
                {pending ? (
                  <>
                    <Spinner size={15} />
                    {t(`action.${action}.confirming`)}
                  </>
                ) : (
                  t(`action.${action}.confirm`)
                )}
              </button>
            </div>
          </>
        )}
      </Modal>
    </>
  )
}
