import { getTranslations } from 'next-intl/server'
import { ArchivePlanButton } from './ArchivePlanButton'
import { PlanTable } from './subscription-plans/PlanTable'
import type { OperatorPlanView } from '@/lib/operator-plan-api'

interface Props {
  items: OperatorPlanView[]
  basePath: string
}

export async function OperatorPlanTable({ items, basePath }: Props) {
  const t = await getTranslations('operatorPlans')

  return (
    <PlanTable
      basePath={basePath}
      labels={{
        table: t('list.title'),
        name: t('table.name'),
        code: t('table.code'),
        price: t('table.price'),
        billing: t('table.interval'),
        subscribers: t('table.subscribers'),
        visibility: t('table.visibility'),
        status: t('table.status'),
        actions: t('table.actions'),
        public: t('table.public'),
        private: t('table.private'),
      }}
      rows={items.map((item) => ({
        id: item.id,
        name: item.name,
        code: item.code,
        priceCents: item.priceCents,
        currency: item.currency,
        intervalLabel: t(
          `table.intervalValue.${item.interval === 'MONTHLY' ? 'monthly' : 'yearly'}`,
        ),
        subscribers: item.subscribers,
        isPublic: item.isPublic,
        lifecycleStatus: item.lifecycleStatus,
        lifecycleLabel: t(`table.lifecycle.${item.lifecycleStatus}`),
        actions:
          item.lifecycleStatus === 'ACTIVE' ? (
            <ArchivePlanButton
              planId={item.id}
              planName={item.name}
              subscribers={item.subscribers}
              iconOnly
            />
          ) : null,
      }))}
    />
  )
}
