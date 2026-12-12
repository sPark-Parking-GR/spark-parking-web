import type { SearchSelectOption } from '@/components/portal/SearchSelect'

export const DEFAULT_TIME_ZONE = 'Europe/Athens'

const FALLBACK_ZONES = [DEFAULT_TIME_ZONE, 'UTC']

function supportedZones(): string[] {
  const intl = Intl as typeof Intl & { supportedValuesOf?: (key: 'timeZone') => string[] }
  return intl.supportedValuesOf?.('timeZone') ?? FALLBACK_ZONES
}

function offsetLabel(zone: string, at: Date): string {
  try {
    const part = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'shortOffset' })
      .formatToParts(at)
      .find((p) => p.type === 'timeZoneName')
    return part?.value ?? ''
  } catch {
    return ''
  }
}

/**
 * Every IANA zone the runtime knows, Athens first, each with its current UTC offset. `current`
 * is kept even when the runtime does not list it, so a stored plan never shows a blank value.
 */
export function timeZoneOptions(current: string, at = new Date()): SearchSelectOption[] {
  const zones = new Set([DEFAULT_TIME_ZONE, ...supportedZones(), 'UTC'])
  if (current) zones.add(current)
  return [...zones].map((zone) => ({
    value: zone,
    label: zone.replace(/_/g, ' '),
    hint: offsetLabel(zone, at),
    keywords: zone,
  }))
}
