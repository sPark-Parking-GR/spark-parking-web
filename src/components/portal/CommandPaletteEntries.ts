import type { NavIcon, NavItem } from '@/lib/nav'

export type PaletteActionId =
  | 'newFacility'
  | 'newTariff'
  | 'newOperatorPlan'
  | 'newDriverPlan'
  | 'inviteOperator'
  | 'inviteAdmin'
  | 'inviteTeam'

interface PaletteActionDef {
  id: PaletteActionId
  href: string
  /** The list page whose nav entry gates this action: the new/invite page applies the same check. */
  requires: string
}

const ACTIONS: PaletteActionDef[] = [
  { id: 'newFacility', href: '/dashboard/facilities/new', requires: '/dashboard/facilities' },
  { id: 'newFacility', href: '/admin/facilities/new', requires: '/admin/facilities' },
  { id: 'newTariff', href: '/dashboard/tariffs/new', requires: '/dashboard/tariffs' },
  { id: 'newTariff', href: '/admin/tariffs/new', requires: '/admin/tariffs' },
  {
    id: 'newOperatorPlan',
    href: '/admin/operator-plans/new',
    requires: '/admin/operator-plans',
  },
  { id: 'newDriverPlan', href: '/admin/driver-plans/new', requires: '/admin/driver-plans' },
  { id: 'inviteOperator', href: '/admin/onboarding', requires: '/admin/onboarding' },
  { id: 'inviteAdmin', href: '/admin/admins', requires: '/admin/admins' },
  { id: 'inviteTeam', href: '/dashboard/team', requires: '/dashboard/team' },
]

export function paletteActionsFor(items: NavItem[]): { id: PaletteActionId; href: string }[] {
  const reachable = new Set(items.map((item) => item.href))
  return ACTIONS.filter((action) => reachable.has(action.requires)).map(({ id, href }) => ({
    id,
    href,
  }))
}

// The record kinds the server action may search for this viewer, read off the same
// role-filtered nav. Only decides whether to ask; the action re-checks the role itself.
const RECORD_ICONS: NavIcon[] = ['facilities', 'operatorDirectory', 'users']

export function canSearchRecords(items: NavItem[]): boolean {
  return items.some((item) => RECORD_ICONS.includes(item.icon))
}

export function foldText(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase().trim()
}

/** Entries whose label contains the query first, then those that match only on `hint`. */
export function filterEntries<T extends { label: string; hint?: string }>(
  entries: T[],
  query: string,
): T[] {
  const needle = foldText(query)
  if (!needle) return entries
  const byLabel = entries.filter((entry) => foldText(entry.label).includes(needle))
  const byHint = entries.filter(
    (entry) =>
      !byLabel.includes(entry) && entry.hint !== undefined && foldText(entry.hint).includes(needle),
  )
  return [...byLabel, ...byHint]
}
