'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { hasPlatformPermission, isPlatformRole } from '@spark/types'
import type { UserRole } from '@spark/types'
import { AuthRequiredError, listFacilities } from './api'
import { listUsers } from './identity-api'
import { getOperators } from './operator-api'
import { getActiveSession } from './session'

export type PaletteRecordKind = 'facility' | 'operator' | 'user'

export interface PaletteRecord {
  kind: PaletteRecordKind
  id: string
  label: string
  sub?: string
  href: string
}

export type PaletteSearchResult =
  { ok: true; records: PaletteRecord[] } | { ok: false; error: 'invalid' | 'forbidden' | 'failed' }

const PER_KIND = 5

const querySchema = z.string().trim().min(2).max(80)

type Search = (q: string) => Promise<PaletteRecord[]>

const searchOperatorFacilities: Search = async (q) => {
  const { items } = await listFacilities({ q, take: PER_KIND })
  return items.map((f) => ({
    kind: 'facility',
    id: f.id,
    label: f.name,
    sub: f.address,
    href: `/dashboard/facilities/${encodeURIComponent(f.id)}`,
  }))
}

const searchAllFacilities: Search = async (q) => {
  const { items } = await listFacilities({ q, take: PER_KIND })
  return items.map((f) => ({
    kind: 'facility',
    id: f.id,
    label: f.name,
    sub: f.address,
    href: `/admin/facilities/${encodeURIComponent(f.id)}`,
  }))
}

// The directory endpoint has no search parameter and the directory page loads it whole, so
// matching here sees exactly what that page would show.
const searchOperators: Search = async (q) => {
  const needle = q.toLocaleLowerCase()
  const operators = await getOperators()
  return operators
    .filter((o) => o.name.toLocaleLowerCase().includes(needle))
    .slice(0, PER_KIND)
    .map((o) => ({
      kind: 'operator',
      id: o.id,
      label: o.name,
      href: `/admin/operators/${encodeURIComponent(o.id)}`,
    }))
}

const searchUsers: Search = async (q) => {
  const { items } = await listUsers({ q, take: PER_KIND })
  return items.map((u) => ({
    kind: 'user',
    id: u.id,
    label: u.displayName ?? u.email,
    ...(u.displayName ? { sub: u.email } : {}),
    href: `/admin/users/${encodeURIComponent(u.id)}`,
  }))
}

// Mirrors the gates of the list pages each kind links into. Account lookup is the identity
// tier's alone: `identity:user.read` is what separates super admins from platform admins.
function searchesFor(role: UserRole): Search[] {
  if (role === 'operator_admin') return [searchOperatorFacilities]
  if (!isPlatformRole(role)) return []
  return [
    searchAllFacilities,
    ...(hasPlatformPermission(role, 'platform:tenant.read') ? [searchOperators] : []),
    ...(hasPlatformPermission(role, 'identity:user.read') ? [searchUsers] : []),
  ]
}

export async function searchPaletteRecords(query: unknown): Promise<PaletteSearchResult> {
  const parsed = querySchema.safeParse(query)
  if (!parsed.success) return { ok: false, error: 'invalid' }

  const session = await getActiveSession()
  if (!session.user) return { ok: false, error: 'forbidden' }
  const searches = searchesFor(session.user.role)
  if (searches.length === 0) return { ok: false, error: 'forbidden' }

  try {
    const groups = await Promise.all(searches.map((search) => search(parsed.data)))
    return { ok: true, records: groups.flat() }
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    return { ok: false, error: 'failed' }
  }
}
