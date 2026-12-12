import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/PageHeader'
import { TariffEditor } from '@/components/TariffEditor'
import { makeKey, ALL_DAYS_MASK } from '@/lib/tariff-schema'
import { requireSession } from '@/lib/dal'
import type { TariffDraft } from '@/lib/tariff-api'
import { DEFAULT_TIME_ZONE } from '@/lib/time-zones'

function buildDefaultDraft(name: string, windowLabel: string): TariffDraft {
  const windowKey = makeKey()
  const tierKey = makeKey()
  return {
    name,
    isActive: true,
    isDefault: false,
    validFrom: null,
    validTo: null,
    timezone: DEFAULT_TIME_ZONE,
    graceMinutes: 0,
    incrementMinutes: 60,
    vehicleTypes: ['car'],
    tiers: [{ key: tierKey, fromMinute: 0, toMinute: null, unit: 'per_block', blockMinutes: 60 }],
    windows: [
      {
        key: windowKey,
        label: windowLabel,
        dayMask: ALL_DAYS_MASK,
        startMinute: 0,
        endMinute: 1440,
      },
    ],
    rates: [{ tierKey, windowKey, priceCents: 0, currency: 'EUR' }],
    caps: [],
  }
}

export default async function AdminNewTariffPlanPage() {
  await requireSession()

  const t = await getTranslations('tariffs')

  return (
    <div className="pt-page">
      <PageHeader
        title={t('new.pageTitle')}
        crumbs={[{ label: t('list.title'), href: '/admin/tariffs' }, { label: t('new.pageTitle') }]}
      />
      <TariffEditor
        mode="create"
        isPlatformAdmin
        plan={buildDefaultDraft(t('new.defaultName'), t('new.defaultWindowLabel'))}
      />
    </div>
  )
}
