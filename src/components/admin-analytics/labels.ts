import { useTranslations } from 'next-intl'

/** Label for a key the API returns (status, role, kind); an unknown key shows as itself rather than failing. */
export function useKeyLabel(group: string): (key: string) => string {
  const t = useTranslations(`adminAnalytics.labels.${group}`)
  return (key) => (t.has(key) ? t(key) : key)
}
