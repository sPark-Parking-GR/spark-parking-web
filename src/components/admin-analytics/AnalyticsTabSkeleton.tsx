import { Card } from '@/components/portal/Card'
import { CardHeadSkeleton, Skeleton, StatCardSkeleton, TableSkeleton } from '@/components/Skeleton'

/** Stand-in for any tab while its data loads: a row of tiles, a chart and a table. */
export function AnalyticsTabSkeleton() {
  return (
    <>
      <div className="pt-kpis" data-count={6}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <StatCardSkeleton key={i} index={i} />
        ))}
      </div>
      <div className="pt-halves">
        <Card>
          <CardHeadSkeleton flat />
          <div className="pt-cbody">
            <Skeleton width="100%" height={250} radius={12} style={{ display: 'block' }} />
          </div>
        </Card>
        <TableSkeleton rows={6} columns={3} />
      </div>
    </>
  )
}
