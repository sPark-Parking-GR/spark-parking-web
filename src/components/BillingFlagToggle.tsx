'use client'

import { useOptimistic, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { CreditCard } from 'lucide-react'
import { Card, CardHead } from '@/components/portal/Card'
import { useToast } from '@/components/portal/Toast'
import { setBillingEnabledAction } from '@/lib/system-flags-actions'
import { Spinner } from './Spinner'

export function BillingFlagToggle({ initialEnabled }: { initialEnabled: boolean }) {
  const t = useTranslations('systemSettings')
  const router = useRouter()
  const [enabled, setEnabled] = useState(initialEnabled)
  const [optimisticEnabled, setOptimisticEnabled] = useOptimistic(enabled)
  const [pending, startTransition] = useTransition()
  const { show } = useToast()

  const toggle = () => {
    const next = !optimisticEnabled
    startTransition(async () => {
      setOptimisticEnabled(next)
      const res = await setBillingEnabledAction(next)
      if (!res.ok) {
        show(t(res.errorKey), 'bad')
        return
      }
      setEnabled(next)
      show(t('updated'))
      router.refresh()
    })
  }

  return (
    <Card index={0} labelledBy="settings-billing">
      <CardHead
        titleId="settings-billing"
        icon={<CreditCard size={20} strokeWidth={1.8} />}
        tone="amber"
        title={t('billing.label')}
        sub={t('billing.description')}
      />
      <div className="pt-cbody pt-stack">
        <label className="pt-check">
          <input
            type="checkbox"
            role="switch"
            className="pt-switch"
            checked={optimisticEnabled}
            disabled={pending}
            aria-label={t('billing.label')}
            onChange={toggle}
          />
          <span>{optimisticEnabled ? t('billing.on') : t('billing.off')}</span>
          {pending ? <Spinner size={16} /> : null}
        </label>
      </div>
    </Card>
  )
}
