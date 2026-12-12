import { CardHeadSkeleton, Skeleton } from '@/components/Skeleton'

function Sk({
  w = '100%',
  h,
  r,
  circle,
}: {
  w?: number | string
  h: number
  r?: number
  circle?: boolean
}) {
  return (
    <Skeleton
      width={w}
      height={h}
      radius={circle ? '50%' : r}
      style={{ display: 'block', flex: 'none' }}
    />
  )
}

/** Mirrors the loaded layout block for block so nothing shifts when the content arrives. */
export function ProfileSkeleton() {
  return (
    <div className="pt-split" aria-hidden="true">
      <div className="pt-sticky">
        <aside className="pt-card pt-idc">
          <div className="pt-idc__cover pt-idc__cover--sk" />
          <div className="pt-idc__in">
            <span className="pt-avatar pt-avatar--sk">
              <Sk h={88} circle />
            </span>
            <div className="pt-idc__text pt-sk-stack">
              <Sk w="60%" h={16} />
              <Sk w="75%" h={11} />
              <Sk w={90} h={24} r={99} />
            </div>
          </div>
          <div className="pt-lnav">
            <Sk h={36} r={10} />
            <Sk h={36} r={10} />
          </div>
        </aside>
      </div>
      <div className="pt-col">
        <section className="pt-card pt-sec">
          <CardHeadSkeleton />
          <div className="pt-cbody">
            <div className="pt-grid2">
              <div className="pt-fwrap">
                <Sk h={56} r={12} />
                <Sk w="90%" h={10} />
              </div>
              <div className="pt-fwrap">
                <Sk h={56} r={12} />
              </div>
            </div>
          </div>
          <div className="pt-cfoot">
            <Sk w={120} h={10} />
            <Sk w={150} h={46} r={12} />
          </div>
        </section>
        <section className="pt-card pt-sec">
          <CardHeadSkeleton />
          <div className="pt-cbody">
            <div className="pt-sk-steps">
              {[0, 1, 2].map((i) => (
                <span key={i}>
                  <Sk w={32} h={32} circle />
                  <Sk h={10} />
                </span>
              ))}
            </div>
            <div className="pt-sk-stack pt-sk-pane">
              <Sk w={150} h={14} />
              <Sk w="85%" h={10} />
              <Sk h={56} r={12} />
              <Sk w={220} h={46} r={12} />
            </div>
            <Sk h={74} r={14} />
          </div>
        </section>
      </div>
    </div>
  )
}
