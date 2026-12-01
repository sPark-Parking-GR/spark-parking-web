import { parseSort, sortRows } from './portal/sort'
import type { SortState, SortValue } from './portal/sort'
import type { TariffPlanListItem } from '@/lib/tariff-api'

export const TARIFF_SORT_VALUES = {
  name: (item) => item.name,
  operator: (item) => item.operatorName,
  status: (item) => (item.isActive ? 0 : 1),
  validity: (item) => (item.validFrom ? new Date(item.validFrom).getTime() : null),
  version: (item) => item.version,
  updated: (item) => new Date(item.updatedAt).getTime(),
} satisfies Record<string, (item: TariffPlanListItem) => SortValue>

type TariffSortKey = keyof typeof TARIFF_SORT_VALUES

/** The plan list is cut into pages after it is loaded whole, so the order is applied before the cut. */
export function sortTariffPlans(
  items: TariffPlanListItem[],
  params: { sort?: string; dir?: string },
  showOperator: boolean,
): TariffPlanListItem[] {
  const keys = Object.keys(TARIFF_SORT_VALUES).filter((key) => showOperator || key !== 'operator')
  const sort: SortState | null = parseSort(params.sort, params.dir, keys)
  if (!sort) return items
  return sortRows(items, TARIFF_SORT_VALUES[sort.key as TariffSortKey], sort.dir)
}
