/**
 * The closed vocabulary of facility amenities. Operators and admins pick from it; search
 * filters on it; ratings are given per offered member of it. Stored on `Facility.amenities`
 * as these exact keys, so a key is never renamed — retire it and add a new one instead.
 *
 * Mirrored byte for byte between the api and web `vendor/types`, and hand-copied into the
 * mobile app's `src/types/amenities.ts`.
 */
export const FACILITY_AMENITY_CATEGORIES = [
  'access',
  'security',
  'vehicles',
  'accessibility',
  'payment',
  'convenience',
] as const

export type FacilityAmenityCategory = (typeof FACILITY_AMENITY_CATEGORIES)[number]

export const FACILITY_AMENITY_DEFINITIONS = [
  { key: '24h_access', category: 'access' },
  { key: 'covered', category: 'access' },
  { key: 'underground', category: 'access' },
  { key: 'gated_entry', category: 'access' },
  { key: 'reservable', category: 'access' },
  { key: 'cctv', category: 'security' },
  { key: 'security_staff', category: 'security' },
  { key: 'well_lit', category: 'security' },
  { key: 'ev_charging', category: 'vehicles' },
  { key: 'motorcycle_parking', category: 'vehicles' },
  { key: 'bike_parking', category: 'vehicles' },
  { key: 'oversized_vehicles', category: 'vehicles' },
  { key: 'car_wash', category: 'vehicles' },
  { key: 'valet', category: 'vehicles' },
  { key: 'disabled_spaces', category: 'accessibility' },
  { key: 'step_free_access', category: 'accessibility' },
  { key: 'elevator', category: 'accessibility' },
  { key: 'family_spaces', category: 'accessibility' },
  { key: 'card_payment', category: 'payment' },
  { key: 'contactless', category: 'payment' },
  { key: 'cash_payment', category: 'payment' },
  { key: 'plate_recognition', category: 'payment' },
  { key: 'restrooms', category: 'convenience' },
  { key: 'shuttle', category: 'convenience' },
  { key: 'park_ride', category: 'convenience' },
] as const satisfies ReadonlyArray<{ key: string; category: FacilityAmenityCategory }>

export type FacilityAmenity = (typeof FACILITY_AMENITY_DEFINITIONS)[number]['key']

export const FACILITY_AMENITIES = FACILITY_AMENITY_DEFINITIONS.map(
  (definition) => definition.key,
) as unknown as readonly [FacilityAmenity, ...FacilityAmenity[]]

export const MAX_AMENITY_FILTERS = 10

export function isFacilityAmenity(value: string): value is FacilityAmenity {
  return (FACILITY_AMENITIES as readonly string[]).includes(value)
}
