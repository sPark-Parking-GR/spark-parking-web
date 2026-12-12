import { Lock } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { UpgradeLink } from '@/components/PlanGate'
import { Card, CardHead, IconTile } from './Card'

interface Props {
  title: string
  /** One or two sentences on what the plan adds: the pitch, not a description of the feature. */
  pitch: string
  /** Label for the upgrade control; defaults to the shared "Upgrade your plan". */
  upgradeLabel?: string
  /** Placeholder shown blurred behind the pitch. Never real data. */
  preview?: ReactNode
  index?: number
  titleId: string
}

const PLACEHOLDER_ROWS = [88, 64, 42, 27]

function PlaceholderPreview() {
  return (
    <ul className="pt-meters">
      {PLACEHOLDER_ROWS.map((width) => (
        <li key={width}>
          <span>—</span>
          <span className="pt-meter">
            <i style={{ '--to': `${width}%` } as CSSProperties} />
          </span>
          <span>—</span>
        </li>
      ))}
    </ul>
  )
}

/**
 * Stands in for a section the operator's plan does not include: a blurred, inert placeholder
 * behind a short pitch and the upgrade control (which says "contact sPark" while billing is
 * off). The preview is decoration only, so it is hidden from assistive tech and never focusable.
 */
export function LockedFeature({ title, pitch, upgradeLabel, preview, index, titleId }: Props) {
  return (
    <Card index={index} labelledBy={titleId} className="pt-locked">
      <div className="pt-locked__preview" aria-hidden="true" inert>
        {preview ?? <PlaceholderPreview />}
      </div>
      <div className="pt-locked__veil">
        <IconTile tone="violet">
          <Lock size={20} strokeWidth={1.8} />
        </IconTile>
        <CardHead level={3} titleId={titleId} title={title} flat />
        <p>{pitch}</p>
        <UpgradeLink label={upgradeLabel} />
      </div>
    </Card>
  )
}
