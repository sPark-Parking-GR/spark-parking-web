'use client'

import { useTranslations } from 'next-intl'
import { Notice } from './portal/Notice'
import { Spinner } from './Spinner'
import type { LifecycleImpactPreview } from '@/lib/lifecycle-api'

interface Props {
  loading: boolean
  error: boolean
  preview: LifecycleImpactPreview | null
  acknowledged: boolean
  onAcknowledgeChange: (value: boolean) => void
}

export function ImpactPreviewPanel({
  loading,
  error,
  preview,
  acknowledged,
  onAcknowledgeChange,
}: Props) {
  const t = useTranslations('adminLifecycle.impact')

  if (loading) {
    return (
      <div className="pt-note pt-t-pri" role="status">
        <Spinner size={18} />
        <div className="pt-note__body">{t('loading')}</div>
      </div>
    )
  }

  if (error || !preview) {
    return (
      <Notice tone="bad" role="alert">
        {t('loadError')}
      </Notice>
    )
  }

  const showAcknowledge = preview.requiresForce && preview.warnings.length > 0
  const hasContent =
    preview.blockers.length > 0 || preview.warnings.length > 0 || preview.effects.length > 0

  return (
    <>
      {preview.blockers.length > 0 ? (
        <Notice tone="bad" role="alert">
          <b>{t('blockersTitle')}</b>
          <ul>
            {preview.blockers.map((blocker) => (
              <li key={blocker.code}>
                {blocker.message} — {blocker.remedy}
              </li>
            ))}
          </ul>
        </Notice>
      ) : null}

      {preview.warnings.length > 0 ? (
        <Notice tone="warn" role="alert">
          <b>{t('warningsTitle')}</b>
          <ul>
            {preview.warnings.map((warning) => (
              <li key={warning.code}>
                {warning.message} ({warning.count})
              </li>
            ))}
          </ul>
          {showAcknowledge ? (
            <label className="pt-check">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => onAcknowledgeChange(e.target.checked)}
              />
              {t('acknowledge')}
            </label>
          ) : null}
        </Notice>
      ) : null}

      {preview.effects.length > 0 ? (
        <Notice tone="info" role="status">
          <b>{t('effectsTitle')}</b>
          <ul>
            {preview.effects.map((effect, index) => (
              <li key={`${effect.entity}-${effect.action}-${index}`}>
                {effect.count} × {effect.entity} — {effect.action}
              </li>
            ))}
          </ul>
        </Notice>
      ) : null}

      {!hasContent ? (
        <Notice tone="info" role="status">
          {t('noImpact')}
        </Notice>
      ) : null}
    </>
  )
}
