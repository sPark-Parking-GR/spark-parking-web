import { ALL_DAYS_MASK, makeKey } from './tariff-schema'
import type { TariffDraft } from './tariff-api'
import { DEFAULT_TIME_ZONE } from '@/lib/time-zones'

interface DefaultDraftOptions {
  name: string
  windowLabel: string
  /** Hourly price in cents; the plain new-plan page starts at free and lets the operator price it. */
  priceCents?: number
  /** A default plan has no vehicle types and covers every slot of the facility without an assignment. */
  asDefault?: boolean
}

export function buildDefaultDraft({
  name,
  windowLabel,
  priceCents = 0,
  asDefault = false,
}: DefaultDraftOptions): TariffDraft {
  const windowKey = makeKey()
  const tierKey = makeKey()
  return {
    name,
    isActive: true,
    isDefault: asDefault,
    validFrom: null,
    validTo: null,
    timezone: DEFAULT_TIME_ZONE,
    graceMinutes: 0,
    incrementMinutes: 60,
    vehicleTypes: asDefault ? [] : ['car'],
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
    rates: [{ tierKey, windowKey, priceCents, currency: 'EUR' }],
    caps: [],
  }
}
