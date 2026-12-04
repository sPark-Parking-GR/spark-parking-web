import {
  FACILITY_AMENITY_CATEGORIES,
  FACILITY_AMENITY_DEFINITIONS,
  isFacilityAmenity,
} from '@spark/types'
import type { FacilityAmenity, FacilityAmenityCategory } from '@spark/types'

export interface AmenityGroup {
  category: FacilityAmenityCategory
  keys: FacilityAmenity[]
}

export const AMENITY_GROUPS: AmenityGroup[] = FACILITY_AMENITY_CATEGORIES.map((category) => ({
  category,
  keys: FACILITY_AMENITY_DEFINITIONS.filter((d) => d.category === category).map((d) => d.key),
}))

export function groupSelectedAmenities(selected: readonly string[]): {
  groups: AmenityGroup[]
  legacy: string[]
} {
  const chosen = new Set(selected)
  const groups = AMENITY_GROUPS.map((g) => ({
    category: g.category,
    keys: g.keys.filter((k) => chosen.has(k)),
  })).filter((g) => g.keys.length > 0)
  const legacy = [...new Set(selected.filter((k) => !isFacilityAmenity(k)))]
  return { groups, legacy }
}

export function humanizeAmenityKey(key: string): string {
  const spaced = key.replace(/[_-]+/g, ' ').trim()
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}
