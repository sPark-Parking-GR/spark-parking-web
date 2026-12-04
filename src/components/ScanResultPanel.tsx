'use client'

import { useTranslations } from 'next-intl'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import type { LucideIcon } from 'lucide-react'
import { AlertTriangle, CheckCircle2, ScanLine, XCircle } from 'lucide-react'
import { Spinner } from './Spinner'
import { Card, CardHead } from './portal/Card'
import { KeyValueGrid } from './portal/KeyValueGrid'
import { StateBlock } from './portal/StateBlock'
import type { Tone as PortalTone } from './portal/tone'
import { formatBookingDate, titleCase } from '@/lib/booking-format'
import type { ScanErrorKey, VerifyQrActionResult } from '@/lib/scan-actions'
import type { CheckInOutcome, TicketVerdict } from '@/lib/scan-api'

type Tone = 'ok' | 'warn' | 'bad'

const PORTAL_TONE: Record<Tone, PortalTone> = {
  ok: 'good',
  warn: 'warn',
  bad: 'bad',
}

const TONE_ICON: Record<Tone, LucideIcon> = {
  ok: CheckCircle2,
  warn: AlertTriangle,
  bad: XCircle,
}

// A booking scanned at another operator's facility gets the identical 404 as one that
// doesn't exist at all — see TicketNotFoundError in the API. There is deliberately no
// "wrong facility" verdict here: adding one back would let a scanning operator learn that
// a code is valid somewhere on the platform, the exact existence oracle the API avoids.
function toneForVerdict(verdict: TicketVerdict, checkIn: CheckInOutcome | null): Tone {
  switch (verdict) {
    case 'valid':
      return checkIn === 'performed' ? 'ok' : 'warn'
    case 'outside_time_window':
      return 'warn'
    default:
      return 'bad'
  }
}

// Redis being unreachable is a working fallback (manual access code), not a dead end, so
// it gets the same cautionary tone as an expired code rather than a hard failure.
function toneForError(errorKey: ScanErrorKey): Tone {
  return errorKey === 'redisUnavailable' ? 'warn' : 'bad'
}

function messagePathFor(result: VerifyQrActionResult): string {
  if (!result.ok) return `errors.${result.errorKey}`

  const { verdict, checkIn } = result.result
  if (verdict === 'valid') {
    switch (checkIn) {
      case 'performed':
        return 'verdict.checkedIn'
      case 'already_checked_in':
        return 'verdict.alreadyCheckedIn'
      case 'not_applicable':
        return 'verdict.validNotApplied'
      default:
        return 'verdict.valid'
    }
  }

  switch (verdict) {
    case 'invalid_signature':
      return 'verdict.invalidSignature'
    case 'outside_time_window':
      return 'verdict.outsideTimeWindow'
    case 'already_used':
      return 'verdict.alreadyUsed'
    case 'not_honourable':
      return 'verdict.notHonourable'
    default:
      return 'errors.genericError'
  }
}

interface Props {
  result: VerifyQrActionResult | null
  pending: boolean
}

export function ScanResultPanel({ result, pending }: Props) {
  const t = useTranslations('scan.result')
  const format = useDashboardFormatters()

  if (pending || !result) {
    return (
      <StateBlock
        variant="card"
        compact
        icon={pending ? <Spinner size={22} /> : <ScanLine size={22} strokeWidth={1.8} />}
        title={pending ? t('pending') : t('idle')}
      />
    )
  }

  const tone = result.ok
    ? toneForVerdict(result.result.verdict, result.result.checkIn)
    : toneForError(result.errorKey)
  const Icon = TONE_ICON[tone]
  const booking = result.ok ? result.result.booking : null

  return (
    <div role="status" aria-live="assertive">
      <Card labelledBy="scan-result-title">
        <CardHead
          titleId="scan-result-title"
          icon={<Icon size={20} strokeWidth={1.8} />}
          tone={PORTAL_TONE[tone]}
          title={t(messagePathFor(result))}
        />
        {booking ? (
          <div className="pt-cbody">
            <KeyValueGrid
              columns={2}
              items={[
                { label: t('fields.facility'), value: booking.facility.name },
                {
                  label: t('fields.vehicle'),
                  value: (
                    <>
                      <span className="pt-plate">{booking.vehiclePlate}</span>{' '}
                      {titleCase(booking.vehicleType)}
                    </>
                  ),
                },
                {
                  label: t('fields.window'),
                  value: `${formatBookingDate(booking.startsAt, format)} → ${formatBookingDate(booking.endsAt, format)}`,
                },
                {
                  label: t('fields.accessCode'),
                  value: <span className="pt-mono">{booking.accessCode}</span>,
                },
              ]}
            />
          </div>
        ) : null}
      </Card>
    </div>
  )
}
