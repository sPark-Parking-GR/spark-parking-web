import { CardHeadSkeleton, Skeleton } from '@/components/Skeleton'

interface Props {
  /** Section cards beside the identity rail. */
  sections?: number
  /** Key/value rows in the identity card. */
  facts?: number
}

/** Loading shape of a detail page: identity card rail beside a column of section cards. */
export function DetailSkeleton({ sections = 3, facts = 4 }: Props) {
  return (
    <div className="pt-split" aria-hidden="true">
      <div className="pt-sticky">
        <div className="pt-card pt-idc">
          <div className="pt-idc__cover" />
          <div className="pt-idc__in">
            <span className="pt-avatar pt-sk" />
            <div className="pt-idc__text">
              <Skeleton width={150} height={18} />
              <Skeleton width={90} height={12} />
            </div>
          </div>
          <div className="pt-kv">
            {Array.from({ length: facts }).map((_, i) => (
              <div className="pt-kv__item pt-sk-stack" key={i}>
                <Skeleton width={80} height={10} />
                <Skeleton width={`${50 + ((i * 17) % 35)}%`} height={14} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="pt-col">
        {Array.from({ length: sections }).map((_, i) => (
          <section className="pt-card" key={i}>
            <CardHeadSkeleton />
            <div className="pt-cbody">
              <div className="pt-sk-stack">
                <Skeleton width="100%" height={14} style={{ display: 'block' }} />
                <Skeleton width="72%" height={14} style={{ display: 'block' }} />
                <Skeleton width="86%" height={14} style={{ display: 'block' }} />
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
