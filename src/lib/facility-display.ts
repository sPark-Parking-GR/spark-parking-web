import type { FacilityKind, FacilitySource } from './api'

export const KIND_META: Record<FacilityKind, { labelKey: string }> = {
  BUSINESS: { labelKey: 'kind.business' },
  FREE_PUBLIC: { labelKey: 'kind.freePublic' },
  RESTRICTED: { labelKey: 'kind.restricted' },
  UNKNOWN: { labelKey: 'kind.unknown' },
}

export const KIND_OPTIONS: { value: FacilityKind; labelKey: string }[] = (
  Object.keys(KIND_META) as FacilityKind[]
).map((value) => ({ value, labelKey: KIND_META[value].labelKey }))

export function sourceLabelKey(source: FacilitySource): string {
  switch (source) {
    case 'OSM':
      return 'source.osm'
    case 'GOOGLE':
      return 'source.google'
    case 'MANUAL':
      return 'source.manual'
    default:
      return 'source.manual'
  }
}
