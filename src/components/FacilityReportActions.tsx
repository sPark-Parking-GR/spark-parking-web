'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Spinner } from './Spinner'
import { setFacilityReportStatusAction } from '@/lib/facility-report-actions'
import { reviewTargetsFor } from '@/lib/facility-report-schema'
import type { FacilityReport } from '@/lib/facility-report-schema'

interface Props {
  id: string
  status: FacilityReport['status']
}

export function FacilityReportActions({ id, status }: Props) {
  const t = useTranslations('adminReports')
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pendingTarget, setPendingTarget] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const apply = (target: string) => {
    setError(null)
    setPendingTarget(target)
    startTransition(async () => {
      const result = await setFacilityReportStatusAction(id, target)
      if (!result.ok) {
        setError(t(result.errorKey))
        return
      }
      router.refresh()
    })
  }

  return (
    <div className="pt-cluster">
      {reviewTargetsFor(status).map((target) => (
        <button
          key={target}
          type="button"
          className={`pt-btn pt-btn--sm${target === 'REVIEWED' ? ' pt-btn--pri' : ''}`}
          disabled={pending}
          aria-busy={pending && pendingTarget === target ? true : undefined}
          onClick={() => apply(target)}
        >
          {pending && pendingTarget === target ? <Spinner size={15} /> : null}
          {t(`actions.${target}`)}
        </button>
      ))}
      {error ? (
        <span className="pt-msg pt-msg--err" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  )
}
