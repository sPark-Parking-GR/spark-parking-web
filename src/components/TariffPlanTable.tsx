import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { Archive, Check, Trash2 } from 'lucide-react'
import { LifecycleActionButton } from './LifecycleActionButton'
import { DataTable } from '@/components/portal/DataTable'
import type { DataColumn } from '@/components/portal/DataTable'
import { StatusPill } from '@/components/portal/StatusPill'
import { TARIFF_SORT_VALUES } from './tariff-sort'
import type { DashboardFormatters } from '@/lib/dashboard-format'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import type { TariffPlanListItem } from '@/lib/tariff-api'

interface Props {
  /** Already in the order the URL asks for: see `sortTariffPlans`. */
  items: TariffPlanListItem[]
  basePath?: string
  showOperator?: boolean
  canWrite?: boolean
  canPurge?: boolean
}

type Translator = Awaited<ReturnType<typeof getTranslations>>

const DATE_MEDIUM: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
}

function formatValidity(
  from: string | null,
  to: string | null,
  t: Translator,
  format: DashboardFormatters,
): string {
  if (!from && !to) return t('table.validityAlways')
  const fmt = (iso: string) => format.dateTime(iso, DATE_MEDIUM)
  if (from && to) return t('table.validityRange', { from: fmt(from), to: fmt(to) })
  if (from) return t('table.validityFrom', { date: fmt(from) })
  return t('table.validityUntil', { date: fmt(to as string) })
}

export async function TariffPlanTable({
  items,
  basePath = '/dashboard/tariffs',
  showOperator = false,
  canWrite = false,
  canPurge = false,
}: Props) {
  const t = await getTranslations('tariffs')
  const format = await getDashboardFormatters()
  const showActions = canWrite || canPurge

  const columns: DataColumn<TariffPlanListItem>[] = [
    {
      id: 'name',
      header: t('table.name'),
      kind: 'primary',
      cell: (item) => (
        <>
          <Link href={`${basePath}/${item.id}`}>{item.name}</Link>
          {item.isDefault ? (
            <StatusPill tone="violet" size="sm">
              {t('table.default')}
            </StatusPill>
          ) : null}
        </>
      ),
      sort: { value: TARIFF_SORT_VALUES.name },
    },
    ...(showOperator
      ? [
          {
            id: 'operator',
            header: t('table.operator'),
            className: 'pt-muted',
            cell: (item: TariffPlanListItem) => item.operatorName,
            sort: { value: TARIFF_SORT_VALUES.operator },
          },
        ]
      : []),
    {
      id: 'status',
      header: t('table.status'),
      cell: (item) =>
        item.isActive ? (
          <StatusPill tone="good" icon={<Check size={13} strokeWidth={2.4} />}>
            {t('table.active')}
          </StatusPill>
        ) : (
          <StatusPill tone="neutral">{t('table.inactive')}</StatusPill>
        ),
      sort: { value: TARIFF_SORT_VALUES.status },
    },
    {
      id: 'vehicles',
      header: t('table.vehicles'),
      className: 'pt-muted',
      cell: (item) =>
        item.vehicleTypes.length > 0
          ? item.vehicleTypes.map((v) => t(`vehicleTypes.${v}`)).join(', ')
          : t('table.allVehicles'),
    },
    {
      id: 'validity',
      header: t('table.validity'),
      className: 'pt-muted',
      cell: (item) => formatValidity(item.validFrom, item.validTo, t, format),
      sort: { value: TARIFF_SORT_VALUES.validity },
    },
    {
      id: 'version',
      header: t('table.version'),
      kind: 'num',
      cell: (item) => `v${item.version}`,
      sort: { value: TARIFF_SORT_VALUES.version },
    },
    {
      id: 'updated',
      header: t('table.updated'),
      kind: 'date',
      className: 'pt-muted',
      cell: (item) => format.dateTime(item.updatedAt, DATE_MEDIUM),
      sort: { value: TARIFF_SORT_VALUES.updated, firstDir: 'desc' },
    },
    ...(showActions
      ? [
          {
            id: 'actions',
            header: t('table.actions'),
            kind: 'actions' as const,
            cell: (item: TariffPlanListItem) => (
              <>
                {canWrite && item.lifecycleStatus === 'ACTIVE' ? (
                  <LifecycleActionButton
                    resourceType="tariff-plan"
                    resourceId={item.id}
                    resourceLabel={item.name}
                    action="archive"
                    icon={<Archive size={18} strokeWidth={1.8} aria-hidden="true" />}
                    triggerClassName="pt-ibtn pt-ibtn--warn"
                    iconOnly
                  />
                ) : null}
                {canPurge && item.lifecycleStatus === 'ACTIVE' ? (
                  <LifecycleActionButton
                    resourceType="tariff-plan"
                    resourceId={item.id}
                    resourceLabel={item.name}
                    action="tombstone"
                    icon={<Trash2 size={18} strokeWidth={1.8} aria-hidden="true" />}
                    triggerClassName="pt-ibtn pt-ibtn--bad"
                    iconOnly
                  />
                ) : null}
              </>
            ),
          },
        ]
      : []),
  ]

  return (
    <DataTable
      label={t('list.title')}
      linked
      rows={items}
      rowKey={(item) => item.id}
      columns={columns}
      sort={{ presorted: true }}
    />
  )
}
