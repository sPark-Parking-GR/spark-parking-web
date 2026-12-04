import { CardHeadSkeleton, FieldSkeleton, Skeleton } from '@/components/Skeleton'

interface Props {
  /** One entry per section card; each number is a row: 1 a full-width field, 2 a pair. */
  sections: number[][]
}

/**
 * Loading shape of an editor page: section cards of fields, the last one ending in the save bar.
 */
export function EditorSkeleton({ sections }: Props) {
  return (
    <div className="pt-col" aria-hidden="true">
      {sections.map((rows, i) => (
        <section className="pt-card" key={i}>
          <CardHeadSkeleton />
          <div className="pt-cbody pt-form">
            {rows.map((count, r) =>
              count === 2 ? (
                <div className="pt-grid2" key={r}>
                  <FieldSkeleton />
                  <FieldSkeleton />
                </div>
              ) : (
                <FieldSkeleton key={r} />
              ),
            )}
          </div>
          {i === sections.length - 1 ? (
            <div className="pt-cfoot">
              <Skeleton width={150} height={14} />
              <div className="pt-btns">
                <Skeleton width={150} height={46} radius={12} />
              </div>
            </div>
          ) : null}
        </section>
      ))}
    </div>
  )
}
