import { CardHeadSkeleton, Skeleton, StatCardSkeleton } from '@/components/Skeleton'

const DAY_COUNT = 7

export function FacilityOverviewSkeleton() {
  return (
    <div className="pt-split" aria-hidden="true">
      <div className="pt-sticky">
        <aside className="pt-card pt-idc">
          <div className="pt-idc__cover" />
          <div className="pt-idc__in">
            <span className="pt-avatar">
              <Skeleton width="100%" height="100%" radius="50%" />
            </span>
            <div className="pt-idc__text">
              <Skeleton width={160} height={16} />
              <Skeleton width={120} height={12} />
              <Skeleton width={90} height={26} radius={999} />
            </div>
          </div>
          <div className="pt-kv">
            <div className="pt-kv__item">
              <Skeleton width={60} height={12} />
              <Skeleton
                width={80}
                height={22}
                radius={999}
                style={{ display: 'block', marginTop: 8 }}
              />
            </div>
            <div className="pt-kv__item">
              <Skeleton width={90} height={12} />
              <Skeleton
                width={150}
                height={22}
                radius={999}
                style={{ display: 'block', marginTop: 8 }}
              />
            </div>
          </div>
        </aside>
      </div>

      <div className="pt-col">
        <div className="pt-kpis" data-count="3">
          {[0, 1, 2].map((i) => (
            <StatCardSkeleton key={i} index={i} />
          ))}
        </div>

        <section className="pt-card">
          <CardHeadSkeleton />
          <div className="pt-cbody">
            <ul className="pt-meters">
              {Array.from({ length: DAY_COUNT }).map((_, i) => (
                <li key={i}>
                  <Skeleton width={32} height={13} />
                  <Skeleton height={8} radius={99} />
                  <Skeleton width={84} height={13} />
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="pt-card">
          <CardHeadSkeleton sub={false} />
          <div className="pt-cbody pt-cluster">
            <Skeleton width={80} height={26} radius={999} />
            <Skeleton width={100} height={26} radius={999} />
            <Skeleton width={70} height={26} radius={999} />
          </div>
        </section>
      </div>
    </div>
  )
}
