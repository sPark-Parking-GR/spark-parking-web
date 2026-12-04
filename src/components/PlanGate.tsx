'use client'

import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { supportTags } from './support-tags'

const BillingContext = createContext(true)

/**
 * Whether the operator can actually reach the billing page. While the billing system flag is
 * off that route does not exist, so an upgrade link would land on a 404; the same spot says
 * to contact sPark instead.
 */
export function PlanGateProvider({
  billingEnabled,
  children,
}: {
  billingEnabled: boolean
  children: ReactNode
}) {
  return <BillingContext.Provider value={billingEnabled}>{children}</BillingContext.Provider>
}

export function useBillingEnabled(): boolean {
  return useContext(BillingContext)
}

export function UpgradeLink({ label }: { label?: string }) {
  const t = useTranslations('planGate')
  const billingEnabled = useBillingEnabled()
  if (!billingEnabled) return <span className="pt-muted">{t.rich('contactUs', supportTags())}</span>
  return (
    <Link href="/dashboard/billing" className="pt-btn pt-btn--sm">
      {label ?? t('upgrade')}
    </Link>
  )
}
