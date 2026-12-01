import { CardHeadSkeleton, EditorSectionSkeleton, FieldSkeleton, Skeleton } from './Skeleton'

/** Mirrors the editor: five section cards (the last with its save bar) beside the quote card. */
export function TariffEditorSkeleton() {
  return (
    <div className="pt-split pt-split--end" aria-hidden="true">
      <div className="pt-col">
        <EditorSectionSkeleton headWidth={96}>
          <div className="pt-grid2">
            <FieldSkeleton />
            <FieldSkeleton />
          </div>
          <div className="pt-grid2">
            <FieldSkeleton />
            <FieldSkeleton />
          </div>
          <div className="pt-grid2">
            <FieldSkeleton />
            <FieldSkeleton />
          </div>
        </EditorSectionSkeleton>

        <EditorSectionSkeleton headWidth={84}>
          <Skeleton height={72} radius={14} />
        </EditorSectionSkeleton>

        <EditorSectionSkeleton headWidth={64}>
          <Skeleton height={72} radius={14} />
        </EditorSectionSkeleton>

        <EditorSectionSkeleton headWidth={110}>
          <Skeleton height={140} radius={14} />
        </EditorSectionSkeleton>

        <section className="pt-card">
          <CardHeadSkeleton />
          <div className="pt-cbody pt-form">
            <Skeleton height={72} radius={14} />
          </div>
          <div className="pt-cfoot">
            <Skeleton width={120} height={10} />
            <Skeleton width={150} height={46} radius={12} />
          </div>
        </section>
      </div>

      <div className="pt-sticky">
        <section className="pt-card">
          <CardHeadSkeleton flat />
          <div className="pt-cbody pt-form">
            <FieldSkeleton />
            <FieldSkeleton />
            <FieldSkeleton />
            <Skeleton height={140} radius={14} />
          </div>
        </section>
      </div>
    </div>
  )
}
