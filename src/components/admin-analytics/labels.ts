import { useTranslations } from 'next-intl'

/**
 * Label for a key the API returns (status, role, kind); an unknown key shows as itself rather
 * than failing. Roles arrive as the database enum (`OPERATOR_ADMIN`) while the catalogue keys
 * them as the wire role (`operator_admin`), hence the lower-case retry.
 */
export function useKeyLabel(group: string): (key: string) => string {
  const t = useTranslations(`adminAnalytics.labels.${group}`)
  return (key) => {
    if (t.has(key)) return t(key)
    const lower = key.toLowerCase()
    return t.has(lower) ? t(lower) : key
  }
}
