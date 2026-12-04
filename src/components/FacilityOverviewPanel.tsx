import type { CSSProperties } from 'react'
import { getTranslations } from 'next-intl/server'
import { Clock, Gauge, MapPin, ParkingSquare, Smartphone, Sparkles } from 'lucide-react'
import { ActivePill, KindPill, PublishedPill } from '@/components/FacilityStatusPills'
import { Card, CardHead } from '@/components/portal/Card'
import { KeyValueGrid } from '@/components/portal/KeyValueGrid'
import { StatusPill } from '@/components/portal/StatusPill'
import { StatCard } from '@/components/StatCard'
import { VEHICLE_ICON } from '@/components/vehicle-icons'
import type { AdminFacility } from '@/lib/api'
import { groupSelectedAmenities, humanizeAmenityKey } from '@/lib/facility-amenities'
import type { VehicleType } from '@spark/types'

const WEEKDAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const

function hourFraction(hhmm: string): number {
  const [h = 0, m = 0] = hhmm.split(':').map(Number)
  return h + m / 60
}

export async function FacilityOverviewPanel({ facility }: { facility: AdminFacility }) {
  const t = await getTranslations('facilities')
  const tAmenities = await getTranslations('amenities')
  const amenities = groupSelectedAmenities(facility.amenities)

  const hoursRows = WEEKDAYS.map((day) => {
    const entry = facility.openingHours.is24h ? null : facility.openingHours.schedule?.[day]
    const is24h = facility.openingHours.is24h
    const from = entry ? Math.min(100, (hourFraction(entry.open) / 24) * 100) : 0
    const to = entry ? Math.min(100, (hourFraction(entry.close) / 24) * 100) : 100
    const label = is24h
      ? t('overview.open24h')
      : entry
        ? `${entry.open}–${entry.close}`
        : t('overview.closed')
    return { day, label, filled: is24h || Boolean(entry), from, to }
  })

  const bookedPct =
    facility.onlineQuota > 0
      ? Math.round((facility.bookedOnlineSpots / facility.onlineQuota) * 100)
      : 0

  return (
    <div className="pt-split">
      <div className="pt-sticky">
        <aside className="pt-card pt-idc pt-rise" aria-label={facility.name}>
          <div className="pt-idc__cover" />
          <div className="pt-idc__in">
            <span className="pt-avatar" aria-hidden="true">
              <ParkingSquare size={38} strokeWidth={1.6} />
            </span>
            <div className="pt-idc__text">
              <b>{facility.name}</b>
              <small>
                <MapPin size={14} strokeWidth={1.8} aria-hidden="true" /> {facility.address}
              </small>
              <div className="pt-cluster">
                <ActivePill active={facility.isActive} />
                <PublishedPill published={facility.isPublished} />
              </div>
            </div>
          </div>
          <KeyValueGrid
            items={[
              { label: t('form.kindLabel'), value: <KindPill kind={facility.kind} /> },
              {
                label: t('stats.vehicleTypes'),
                value:
                  facility.vehicleTypes.length === 0 ? (
                    '—'
                  ) : (
                    <span className="pt-cluster">
                      {facility.vehicleTypes.map((vehicleType) => {
                        const Icon = VEHICLE_ICON[vehicleType.toLowerCase() as VehicleType]
                        return (
                          <StatusPill
                            key={vehicleType}
                            tone="neutral"
                            icon={<Icon size={13} strokeWidth={2.4} />}
                          >
                            {t(`vehicleTypes.${vehicleType.toLowerCase()}`)}
                          </StatusPill>
                        )
                      })}
                    </span>
                  ),
              },
            ]}
          />
        </aside>
      </div>

      <div className="pt-col">
        <div className="pt-kpis" data-count="3">
          <StatCard
            index={0}
            icon={ParkingSquare}
            tone="cyan"
            label={t('stats.totalSpots')}
            value={facility.totalCapacity}
          />
          <StatCard
            index={1}
            icon={Smartphone}
            tone="blue"
            label={t('stats.onlineQuota')}
            value={facility.onlineQuota}
          />
          <StatCard
            index={2}
            icon={Gauge}
            tone="violet"
            label={t('overview.onlineAvailability')}
            value={`${bookedPct}%`}
            trend={t('overview.ringHint', {
              booked: facility.bookedOnlineSpots,
              onlineQuota: facility.onlineQuota,
            })}
          />
        </div>

        <Card index={3} labelledBy="facility-hours">
          <CardHead
            flat
            titleId="facility-hours"
            icon={<Clock size={20} strokeWidth={1.8} />}
            tone="amber"
            title={t('overview.activeHours')}
            sub={t('overview.activeHoursSub')}
          />
          <div className="pt-cbody">
            <ul className="pt-meters">
              {hoursRows.map((row) => (
                <li key={row.day}>
                  <span>{t(`overview.days.${row.day}`)}</span>
                  <span className="pt-meter" aria-hidden="true">
                    {row.filled ? (
                      <i
                        style={{ '--from': `${row.from}%`, '--to': `${row.to}%` } as CSSProperties}
                      />
                    ) : null}
                  </span>
                  <span>{row.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card index={4} labelledBy="facility-amenities">
          <CardHead
            flat
            titleId="facility-amenities"
            icon={<Sparkles size={20} strokeWidth={1.8} />}
            tone="violet"
            title={t('overview.amenities')}
          />
          <div className="pt-cbody">
            {facility.amenities.length === 0 ? (
              <p className="pt-muted">{t('overview.noAmenities')}</p>
            ) : (
              <div className="pt-col">
                {amenities.groups.map((group) => (
                  <div key={group.category} className="pt-field">
                    <span className="pt-label">{tAmenities(`categories.${group.category}`)}</span>
                    <div className="pt-cluster">
                      {group.keys.map((key) => (
                        <StatusPill key={key} tone="neutral">
                          {tAmenities(`items.${key}`)}
                        </StatusPill>
                      ))}
                    </div>
                  </div>
                ))}
                {amenities.legacy.length > 0 ? (
                  <div className="pt-cluster">
                    {amenities.legacy.map((key) => (
                      <StatusPill key={key} tone="neutral">
                        {humanizeAmenityKey(key)}
                      </StatusPill>
                    ))}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
