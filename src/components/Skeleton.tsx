import type { CSSProperties, ReactNode } from 'react'
import { useTranslations } from 'next-intl'

interface SkeletonProps {
  width?: string | number
  height?: string | number
  radius?: string | number
  className?: string
  style?: CSSProperties
}

/** One shimmer block. Inline so it can sit in a text row; use `style={{ display: 'block' }}` to stack. */
export function Skeleton({ width, height = '1em', radius = 8, className, style }: SkeletonProps) {
  return (
    <span
      className={`pt-sk pt-sk--inline${className ? ` ${className}` : ''}`}
      style={{ width, height, borderRadius: radius, ...style }}
      aria-hidden="true"
    />
  )
}

/** A label plus a 44px input, matching `.pt-field`. */
export function FieldSkeleton() {
  return (
    <div className="pt-field">
      <Skeleton width={96} height={12} />
      <Skeleton width="100%" height={44} radius={12} />
    </div>
  )
}

/** Mirrors `CardHead`: icon tile, title, subtitle. */
export function CardHeadSkeleton({ flat, sub = true }: { flat?: boolean; sub?: boolean }) {
  return (
    <div className={`pt-chead${flat ? ' pt-chead--flat' : ''}`} aria-hidden="true">
      {flat ? null : <Skeleton width={40} height={40} radius={12} style={{ flex: 'none' }} />}
      <div className="pt-chead__grow pt-sk-stack">
        <Skeleton width={140} height={14} />
        {sub ? <Skeleton width={220} height={10} /> : null}
      </div>
    </div>
  )
}

/** A section card (`Card` + `CardHead` + `.pt-cbody`) with skeleton content. */
export function EditorSectionSkeleton({
  headWidth = 96,
  children,
}: {
  headWidth?: number
  children: ReactNode
}) {
  return (
    <section className="pt-card" aria-hidden="true">
      <div className="pt-chead">
        <Skeleton width={40} height={40} radius={12} style={{ flex: 'none' }} />
        <div className="pt-chead__grow pt-sk-stack">
          <Skeleton width={headWidth} height={14} />
          <Skeleton width={220} height={10} />
        </div>
      </div>
      <div className="pt-cbody pt-form">{children}</div>
    </section>
  )
}

/** Table card placeholder; announces itself once as loading. */
export function TableSkeleton({ rows = 6, columns = 5 }: { rows?: number; columns?: number }) {
  const t = useTranslations('portal')
  return (
    <div className="pt-card" role="status" aria-label={t('loadingData')}>
      <div className="pt-tblwrap" aria-hidden="true">
        <table className="pt-tbl">
          <thead>
            <tr>
              {Array.from({ length: columns }).map((_, c) => (
                <th key={c}>
                  <Skeleton width={`${40 + ((c * 17) % 30)}%`} height={10} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, r) => (
              <tr key={r}>
                {Array.from({ length: columns }).map((_, c) => (
                  <td key={c}>
                    <Skeleton
                      width={
                        c === 0 ? `${55 + ((r * 13) % 30)}%` : `${35 + (((r + c) * 11) % 30)}%`
                      }
                      height={12}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** Mirrors `StatCard` so the KPI row does not shift when values arrive. */
export function StatCardSkeleton({ index = 0 }: { index?: number }) {
  return (
    <article className="pt-card pt-kpi" aria-hidden="true" data-state="loading">
      <div className="pt-kpi__top">
        <Skeleton width={36} height={36} radius={11} style={{ flex: 'none' }} />
        <Skeleton width={`${50 + ((index * 13) % 30)}%`} height={12} />
      </div>
      <div>
        <Skeleton width={`${44 + ((index * 17) % 34)}%`} height={28} style={{ display: 'block' }} />
        <Skeleton width="34%" height={10} style={{ display: 'block', marginTop: 12 }} />
      </div>
    </article>
  )
}

/** List rows (`.pt-list`): tile, two lines, amount, pill. */
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="pt-sk-rows" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div className="pt-sk-row" key={i}>
          <Skeleton width={40} height={40} radius={12} style={{ flex: 'none' }} />
          <div className="pt-sk-stack" style={{ flex: 1, gap: 8 }}>
            <Skeleton width={`${42 + ((i * 19) % 30)}%`} height={12} style={{ display: 'block' }} />
            <Skeleton width={`${24 + ((i * 11) % 20)}%`} height={10} style={{ display: 'block' }} />
          </div>
          <Skeleton width={56} height={12} />
          <Skeleton width={84} height={24} radius={99} />
        </div>
      ))}
    </div>
  )
}
