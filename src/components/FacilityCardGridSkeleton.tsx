import { CardHeadSkeleton, Skeleton } from '@/components/Skeleton'

// An operator can have at most one facility (the one-facility-per-operator cap), so the
// real FacilityCardGrid they'll see never has more than one card — match that exactly
// rather than guessing at a row of placeholders that will immediately shrink to one.
export function FacilityCardGridSkeleton() {
  return (
    <div className="pt-cards" aria-hidden="true">
      <section className="pt-card">
        <CardHeadSkeleton />
        <div className="pt-cbody pt-stack">
          <div className="pt-cluster">
            <Skeleton width={72} height={22} radius={999} />
            <Skeleton width={88} height={22} radius={999} />
            <Skeleton width={72} height={22} radius={999} />
          </div>
          <div className="pt-kv pt-kv--2">
            <div className="pt-kv__item">
              <Skeleton width={70} height={12} />
              <Skeleton width={40} height={16} style={{ display: 'block', marginTop: 8 }} />
            </div>
            <div className="pt-kv__item">
              <Skeleton width={70} height={12} />
              <Skeleton width={40} height={16} style={{ display: 'block', marginTop: 8 }} />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
