/** Wire values the mobile spot sheet sends; the API maps them onto its own enum. */
export const FACILITY_REPORT_REASONS = ['closed', 'paid', 'wrongPin', 'other'] as const
export type FacilityReportReason = (typeof FACILITY_REPORT_REASONS)[number]

export const FACILITY_REPORT_STATUSES = ['OPEN', 'REVIEWED', 'DISMISSED'] as const
export type FacilityReportStatus = (typeof FACILITY_REPORT_STATUSES)[number]

export const FACILITY_VOTE_VALUES = ['UP', 'DOWN'] as const
export type FacilityVoteValue = (typeof FACILITY_VOTE_VALUES)[number]

export const FACILITY_SPOT_TYPES = ['STREET', 'LOT', 'GARAGE', 'PRIVATE'] as const
export type FacilitySpotType = (typeof FACILITY_SPOT_TYPES)[number]

export const OPENING_WEEKDAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const
export type OpeningWeekday = (typeof OPENING_WEEKDAYS)[number]

/** Minutes from local midnight; `close <= open` means the window runs past midnight. */
export interface OpeningWindow {
  open: number
  close: number
}

/**
 * Public read model of a facility's hours. `days` is null when the hours are unknown (not
 * 24h and no schedule), which is distinct from a day mapped to `[]` (closed that day).
 */
export interface FacilityOpeningHoursView {
  is24h: boolean
  timezone: string
  days: Record<OpeningWeekday, OpeningWindow[]> | null
}

export interface FacilityVoteSummary {
  voteScore: number
  voteCount: number
  myVote: FacilityVoteValue | null
}

export interface FacilityReportReceipt {
  id: string
  status: FacilityReportStatus
}

export interface FacilityEta {
  distanceMeters: number
  durationSeconds: number
  provider: string
}

export interface FacilityRoute {
  distanceMeters: number
  durationSeconds: number
  minutes: number
  km: number
  /** [lng, lat] pairs, GeoJSON order. */
  coordinates: Array<[number, number]>
  provider: string
}

export interface FacilityEtaBatchItem {
  facilityId: string
  /** null for an unknown, unroutable or out-of-range facility. */
  distanceMeters: number | null
  durationSeconds: number | null
}

export interface FacilityEtaBatch {
  items: FacilityEtaBatchItem[]
}

export const PARKING_OUTCOMES = ['PARKED', 'FULL', 'ABANDONED'] as const
export type ParkingOutcome = (typeof PARKING_OUTCOMES)[number]

export const CHECK_IN_CONFIDENCES = ['VERIFIED', 'LIKELY', 'SELF_REPORTED', 'REJECTED'] as const
export type CheckInConfidence = (typeof CHECK_IN_CONFIDENCES)[number]

export const CHECK_IN_SOURCES = ['PROMPT', 'MANUAL'] as const
export type CheckInSource = (typeof CHECK_IN_SOURCES)[number]

/** Body of `POST /facilities/:id/check-ins`. Location is optional; without it the claim is self-reported. */
export interface CheckInRequest {
  outcome: ParkingOutcome
  source: CheckInSource
  lat?: number
  lng?: number
  accuracyMeters?: number
  speedMps?: number
  /** Android's mock-location flag from `expo-location`. */
  mocked?: boolean
  /** When the rider last started navigation to this spot, as an ISO datetime. */
  navigatedAt?: string
}

export interface CheckInReceipt {
  id: string
  facilityId: string
  outcome: ParkingOutcome
  confidence: CheckInConfidence
  distanceMeters: number | null
  startedAt: string
  /** Null unless closed; only a PARKED check-in stays open. */
  endedAt: string | null
}

export interface CheckInEndReceipt {
  id: string
  endedAt: string
}

export interface ActiveCheckIn {
  id: string
  facilityId: string
  facilityName: string
  outcome: ParkingOutcome
  startedAt: string
}

export interface ActiveCheckInResponse {
  checkIn: ActiveCheckIn | null
}

export const STATS_LEVELS = ['low', 'medium', 'high'] as const
export type StatsLevel = (typeof STATS_LEVELS)[number]

/** How likely a rider is to find a place right now; `high` is the good answer. */
export type LikelyNow = StatsLevel

export interface FreeSpotLastActivity {
  outcome: 'PARKED' | 'FULL'
  minutesAgo: number
}

export interface FreeSpotSuccessRate {
  found: number
  total: number
  windowDays: 30
}

export interface FreeSpotBusyHour {
  hour: number
  /** How hard it usually is to find a place at this hour: `high` means usually full. */
  level: StatsLevel
}

/**
 * Present on `GET /facilities/:id` for FREE_PUBLIC spots (null for any other kind). Every
 * part is null until the spot has enough reports to say something honest.
 */
export interface FreeSpotStats {
  lastActivity: FreeSpotLastActivity | null
  successRate: FreeSpotSuccessRate | null
  /** Today's weekday in the spot's timezone; only hours that have data are listed. */
  busyHours: FreeSpotBusyHour[] | null
  typicalStayMinutes: number | null
}
