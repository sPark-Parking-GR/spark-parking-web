import { Skeleton } from '@/components/Skeleton'

const BAR_HEIGHTS = [38, 52, 44, 61, 57, 70, 48, 66, 74, 62, 80, 72]
const BAR_RADIUS = '6px 6px 2px 2px'

const block = { display: 'block' } as const

export function ChartSkeleton() {
  return (
    <div className="pt-chart" aria-hidden="true" data-state="loading">
      <div className="pt-chart__sk-y">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} width={40} height={10} style={block} />
        ))}
      </div>
      <div className="pt-chart__sk-bars">
        {BAR_HEIGHTS.map((h, i) => (
          <Skeleton key={i} height={`${h}%`} radius={BAR_RADIUS} style={block} />
        ))}
      </div>
      <div className="pt-chart__sk-x">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width={44} height={10} style={block} />
        ))}
      </div>
    </div>
  )
}

export function GaugeSkeleton() {
  return (
    <>
      <div className="pt-gauge" aria-hidden="true" data-state="loading">
        <svg viewBox="0 0 200 112">
          <path className="pt-gauge__trk pt-gauge__trk--idle" d="M16 100a84 84 0 0 1 168 0" />
        </svg>
        <div className="pt-gauge__num">
          <Skeleton width={84} height={34} style={{ ...block, margin: '0 auto' }} />
        </div>
      </div>
      <div className="pt-side" aria-hidden="true">
        <Skeleton width={170} height={12} style={block} />
        <Skeleton width={120} height={10} style={block} />
      </div>
    </>
  )
}
