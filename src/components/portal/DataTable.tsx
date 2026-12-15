import type { ReactNode } from 'react'
import { BulkBar, RowCheck, SelectAllCheck, SelectionProvider } from './selection'
import type { BulkAction } from './selection'
import { SortedBody } from './SortedBody'
import type { SortableRow } from './SortedBody'
import { SortHeader } from './SortHeader'
import { SortSelect } from './SortSelect'
import { StateBlock } from './StateBlock'
import { TableCard } from './TableCard'
import type { SortDir, SortParams, SortState, SortValue } from './sort'
import type { Tone } from './tone'

export interface DataColumn<T> {
  id: string
  /** Column name; also the stacked-row label on phones. Visually hidden for `actions`. */
  header: string
  cell: (row: T) => ReactNode
  /**
   * `primary` is the bold first column; `actions` is the right-aligned row actions; `num` is a
   * count or money amount and `date` a date, both right-aligned with tabular figures.
   */
  kind?: 'primary' | 'actions' | 'num' | 'date'
  className?: string
  /** Makes the column sortable by `value`; `firstDir` is the direction of the first click. */
  sort?: { value: (row: T) => SortValue; firstDir?: SortDir }
}

export interface DataTableSort {
  /** The order the rows already arrive in. Shown as active until a column is chosen. */
  default?: SortState
  /** The caller ordered the rows from the same URL params (a page that sorts before it pages). */
  presorted?: boolean
  /** Rename the params when a page holds more than one sortable table. */
  params?: SortParams
}

interface Props<T> {
  id?: string
  /** Titled card head; without one pass `label`, the card's accessible name. */
  title?: string
  label?: string
  sub?: string
  icon?: ReactNode
  tone?: Tone
  rows: T[]
  rowKey: (row: T) => string
  columns: DataColumn<T>[]
  /** The whole row clicks through to the primary column's link. */
  linked?: boolean
  /**
   * Opt-in sorting by `columns[].sort`, held in the URL. Only for a table that holds the FULL
   * result set (or whose page sorts it before paging): sorting one page of a server-paged list
   * would pass off a local order as a global one.
   */
  sort?: DataTableSort
  /**
   * Shown instead of the table when there are no rows; `action` is the primary way out and is
   * left out when the person cannot take it. A page that draws its own empty state omits this.
   */
  empty?: { icon: ReactNode; title: string; message?: string; action?: ReactNode }
  /**
   * Opt-in row selection with a toolbar of the operations this entity supports. `storageKey`
   * keeps the picks across pages; `name` labels each row's checkbox for screen readers.
   */
  bulk?: {
    storageKey: string
    actions: BulkAction[]
    name: (row: T) => string
    /** Rows the operations cannot apply to (e.g. an invite already accepted) get no checkbox. */
    selectable?: (row: T) => boolean
  }
}

const isNumeric = (kind: DataColumn<unknown>['kind']) => kind === 'num' || kind === 'date'

/** Titled `TableCard` with a stacked-row table; an empty list swaps the table for a state. */
export function DataTable<T>({
  id,
  title,
  label,
  sub,
  icon,
  tone,
  rows,
  rowKey,
  columns,
  linked,
  sort,
  empty,
  bulk,
}: Props<T>) {
  const sortable = columns.flatMap((col) => (col.sort ? [{ col, sort: col.sort }] : []))
  const keys = sortable.map(({ col }) => col.id)
  const sortProps = { keys, fallback: sort?.default, params: sort?.params }
  const reorders = sortable.length > 0 && !sort?.presorted

  const renderRow = (row: T) => (
    <tr key={rowKey(row)}>
      {bulk ? (
        <td className="pt-c-select">
          {bulk.selectable?.(row) === false ? null : (
            <RowCheck id={rowKey(row)} name={bulk.name(row)} />
          )}
        </td>
      ) : null}
      {columns.map((col) => {
        const content = col.cell(row)
        if (col.kind === 'actions') {
          return (
            <td key={col.id} className="pt-c-actions">
              <div className="pt-cluster">{content}</div>
            </td>
          )
        }
        if (col.kind === 'primary') {
          return (
            <td key={col.id} className="pt-ref">
              {content}
            </td>
          )
        }
        const className = [
          col.kind === 'num' ? 'pt-r pt-num' : col.kind === 'date' ? 'pt-r' : undefined,
          col.className,
        ]
          .filter(Boolean)
          .join(' ')
        return (
          <td key={col.id} data-label={col.header} className={className || undefined}>
            {content}
          </td>
        )
      })}
    </tr>
  )

  const sortableRows: SortableRow[] = reorders
    ? rows.map((row) => ({
        key: rowKey(row),
        node: renderRow(row),
        values: Object.fromEntries(sortable.map(({ col, sort: s }) => [col.id, s.value(row)])),
      }))
    : []

  const card = (
    <TableCard title={title} titleId={id} label={label} sub={sub} icon={icon} tone={tone}>
      {rows.length === 0 && empty ? (
        <StateBlock
          icon={empty.icon}
          title={empty.title}
          message={empty.message}
          action={empty.action}
        />
      ) : (
        <>
          {sortable.length > 0 ? (
            <SortSelect
              {...sortProps}
              refetch={!reorders}
              options={sortable.map(({ col }) => ({ key: col.id, label: col.header }))}
            />
          ) : null}
          {bulk ? (
            <div className="pt-selectbar">
              <SelectAllCheck>{label ?? title}</SelectAllCheck>
            </div>
          ) : null}
          <table className={`pt-tbl pt-tbl--stack${linked ? ' pt-tbl--rows' : ''}`}>
            <thead>
              <tr>
                {bulk ? (
                  <th scope="col" className="pt-c-select">
                    <SelectAllCheck />
                  </th>
                ) : null}
                {columns.map((col) => {
                  if (col.kind === 'actions') {
                    return (
                      <th key={col.id} scope="col" className="pt-c-actions">
                        <span className="pt-sr">{col.header}</span>
                      </th>
                    )
                  }
                  if (col.sort) {
                    return (
                      <SortHeader
                        key={col.id}
                        {...sortProps}
                        refetch={!reorders}
                        sortKey={col.id}
                        firstDir={col.sort.firstDir}
                        align={isNumeric(col.kind) ? 'end' : undefined}
                      >
                        {col.header}
                      </SortHeader>
                    )
                  }
                  return (
                    <th
                      key={col.id}
                      scope="col"
                      className={isNumeric(col.kind) ? 'pt-r' : undefined}
                    >
                      {col.header}
                    </th>
                  )
                })}
              </tr>
            </thead>
            {reorders ? (
              <SortedBody {...sortProps} rows={sortableRows} />
            ) : (
              <tbody>{rows.map(renderRow)}</tbody>
            )}
          </table>
        </>
      )}
    </TableCard>
  )

  if (!bulk) return card
  return (
    <SelectionProvider
      storageKey={bulk.storageKey}
      ids={rows.filter((row) => bulk.selectable?.(row) !== false).map(rowKey)}
    >
      <BulkBar actions={bulk.actions} />
      {card}
    </SelectionProvider>
  )
}
