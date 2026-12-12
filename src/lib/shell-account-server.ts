import { getTranslations } from 'next-intl/server'
import type { AuthUser } from '@spark/types'
import { ApiError, AuthRequiredError, apiFetch } from '@/lib/api'

export async function roleLabelFor(role: AuthUser['role']): Promise<string> {
  const t = await getTranslations('shell')
  const labels: Record<AuthUser['role'], string> = {
    guest: t('roleGuest'),
    user: t('roleUser'),
    operator_staff: t('roleOperatorStaff'),
    operator_admin: t('roleOperatorAdmin'),
    platform_admin: t('rolePlatformAdmin'),
    super_admin: t('roleSuperAdmin'),
  }
  return labels[role]
}

/**
 * The name comes from the database, not the session cookie: /dashboard and /admin each keep
 * their own cookie copy, and an edit made under one path never reaches the other's copy.
 * Falls back to the cookie's snapshot so a failed lookup cannot take the whole shell down.
 */
export async function currentDisplayName(user: AuthUser): Promise<string | undefined> {
  try {
    const profile = await apiFetch<Pick<AuthUser, 'displayName'>>('/auth/me')
    return typeof profile.displayName === 'string' && profile.displayName
      ? profile.displayName
      : undefined
  } catch (error) {
    if (error instanceof ApiError || error instanceof AuthRequiredError) return user.displayName
    throw error
  }
}
