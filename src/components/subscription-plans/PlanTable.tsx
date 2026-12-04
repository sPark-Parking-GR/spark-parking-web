import Link from 'next/link'
import type { ReactNode } from 'react'
import { DataTable } from '@/components/portal/DataTable'
import { StatusPill } from '@/components/portal/StatusPill'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { PlanLifecyclePill } from './PlanLifecyclePill'
import type { PlanLifecycle } from './PlanLifecyclePill'

export interface PlanRow {
  id: string
  name: string
  code: string
  priceCents: number
  currency: string
  intervalLabel: string
  subscribers: number
  isPublic: boolean
  lifecycleStatus: PlanLifecycle
  lifecycleLabel: string
  /** Row action, e.g. the archive button; rendered by the caller so it keeps its own copy. */
  actions?: ReactNode
}

export interface PlanTableLabels {
  table: string
  name: string
  code: string
  price: string
  billing: string
  subscribers: string
  visibility: string
  status: string
  actions: string
  public: string
  private: string
}

interface Props {
  rows: PlanRow[]
  basePath: string
  labels: PlanTableLabels
}

/** The plan catalog list shared by driver and operator plans. */
export function PlanTable({ rows, basePath, labels }: Props) {
  const format = useDashboardFormatters()

  return (
    <DataTable
      label={labels.table}
      rows={rows}
      rowKey={(row) => row.id}
      columns={[
        {
          id: 'name',
          header: labels.name,
          kind: 'primary',
          cell: (row) => <Link href={`${basePath}/${row.id}`}>{row.name}</Link>,
          sort: { value: (row) => row.name },
        },
        {
          id: 'code',
          header: labels.code,
          className: 'pt-mono pt-muted',
          cell: (row) => row.code,
          sort: { value: (row) => row.code },
        },
        {
          id: 'price',
          header: labels.price,
          kind: 'num',
          cell: (row) => format.money(row.priceCents, row.currency),
          sort: { value: (row) => row.priceCents },
        },
        {
          id: 'billing',
          header: labels.billing,
          className: 'pt-muted',
          cell: (row) => row.intervalLabel,
          sort: { value: (row) => row.intervalLabel },
        },
        {
          id: 'subscribers',
          header: labels.subscribers,
          kind: 'num',
          cell: (row) => format.number(row.subscribers),
          sort: { value: (row) => row.subscribers },
        },
        {
          id: 'visibility',
          header: labels.visibility,
          cell: (row) => (
            <StatusPill tone={row.isPublic ? 'blue' : 'neutral'} size="sm">
              {row.isPublic ? labels.public : labels.private}
            </StatusPill>
          ),
          sort: { value: (row) => (row.isPublic ? labels.public : labels.private) },
        },
        {
          id: 'status',
          header: labels.status,
          cell: (row) => (
            <PlanLifecyclePill status={row.lifecycleStatus} label={row.lifecycleLabel} />
          ),
          sort: { value: (row) => row.lifecycleLabel },
        },
        {
          id: 'actions',
          header: labels.actions,
          kind: 'actions',
          cell: (row) => row.actions,
        },
      ]}
    />
  )
}
