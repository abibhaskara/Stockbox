/** @jsxImportSource react */
'use client';

import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useUi } from '../i18n';
import { cn, focusRing } from '../lib/cn';
import { useIsMobile } from '../lib/use-media-query';

export type DataTableColumn<Row> = {
  id: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  /** Numbers (money, quantities) are right-aligned: Poppins digits are proportional. */
  numeric?: boolean;
  /** Returns the value to sort by; makes the header clickable. */
  sortValue?: (row: Row) => string | number;
  className?: string;
};

export type DataTableProps<Row> = {
  rows: Row[];
  columns: DataTableColumn<Row>[];
  /** Stable row key: the row's ULID (`brg_01…`), never a row number. */
  rowKey: (row: Row) => string;
  /** Accessible table name. */
  caption: string;
  onRowClick?: (row: Row) => void;
  selectedKey?: string;
  /** Mobile (< 768px) card: title, meta line, number on the right. */
  mobileCard?: (row: Row) => {
    title: ReactNode;
    meta?: ReactNode;
    value?: ReactNode;
    badge?: ReactNode;
  };
  /** Height of the scroll area once rows are virtualized (> 100 rows). */
  maxHeight?: number;
  className?: string;
};

type Sort = { id: string; direction: 'asc' | 'desc' } | null;

export const VIRTUALIZE_AFTER = 100;

/** Desktop table · mobile card list. Sortable headers, virtualized beyond 100 rows. */
export function DataTable<Row>({
  rows,
  columns,
  rowKey,
  caption,
  onRowClick,
  selectedKey,
  mobileCard,
  maxHeight = 560,
  className,
}: DataTableProps<Row>) {
  const { t, locale } = useUi();
  const mobile = useIsMobile();
  const [sort, setSort] = useState<Sort>(null);

  const sorted = useMemo(() => {
    const column = sort && columns.find((c) => c.id === sort.id);
    if (!sort || !column?.sortValue) return rows;
    const get = column.sortValue;
    const collator = new Intl.Collator(locale === 'id' ? 'id-ID' : 'en', { numeric: true });
    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const va = get(a);
      const vb = get(b);
      const result =
        typeof va === 'number' && typeof vb === 'number'
          ? va - vb
          : collator.compare(String(va), String(vb));
      return result * factor;
    });
  }, [rows, columns, sort, locale]);

  const toggleSort = (id: string) =>
    setSort((current) =>
      current?.id !== id
        ? { id, direction: 'asc' }
        : current.direction === 'asc'
          ? { id, direction: 'desc' }
          : null,
    );

  if (mobile && mobileCard) {
    return (
      <ul aria-label={caption} className={cn('flex flex-col divide-y divide-border', className)}>
        {sorted.map((row) => {
          const card = mobileCard(row);
          const key = rowKey(row);
          const body = (
            <>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
                <span className="truncate text-body-lg font-medium">{card.title}</span>
                {card.meta ? (
                  <span className="truncate text-caption text-muted-foreground">{card.meta}</span>
                ) : null}
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1">
                {card.value ? (
                  <span className="text-body-lg font-semibold">{card.value}</span>
                ) : null}
                {card.badge}
              </span>
            </>
          );
          return (
            <li key={key}>
              {onRowClick ? (
                <button
                  type="button"
                  onClick={() => onRowClick(row)}
                  className={cn(
                    'flex min-h-14 w-full cursor-pointer items-center gap-3 px-1 py-3 hover:bg-muted',
                    focusRing,
                  )}
                >
                  {body}
                </button>
              ) : (
                <div className="flex min-h-14 items-center gap-3 px-1 py-3">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <TableBody
      rows={sorted}
      columns={columns}
      rowKey={rowKey}
      caption={caption}
      onRowClick={onRowClick}
      selectedKey={selectedKey}
      maxHeight={maxHeight}
      className={className}
      sort={sort}
      onSort={toggleSort}
      sortLabels={{ asc: t('sortAscending'), desc: t('sortDescending') }}
    />
  );
}

function TableBody<Row>({
  rows,
  columns,
  rowKey,
  caption,
  onRowClick,
  selectedKey,
  maxHeight,
  className,
  sort,
  onSort,
  sortLabels,
}: Omit<DataTableProps<Row>, 'mobileCard'> & {
  maxHeight: number;
  sort: Sort;
  onSort: (id: string) => void;
  sortLabels: { asc: string; desc: string };
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const virtual = rows.length > VIRTUALIZE_AFTER;
  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual returns fresh functions by design
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 44,
    overscan: 10,
    enabled: virtual,
  });
  const items = virtual ? virtualizer.getVirtualItems() : null;
  const visible = items
    ? items.map((item) => ({ row: rows[item.index] as Row, index: item.index }))
    : rows.map((row, index) => ({ row, index }));
  const padTop = items?.[0]?.start ?? 0;
  const padBottom =
    items && items.length ? virtualizer.getTotalSize() - (items[items.length - 1]?.end ?? 0) : 0;

  return (
    <div
      ref={scrollRef}
      className={cn('overflow-auto rounded-lg border border-border', className)}
      style={virtual ? { maxHeight } : undefined}
    >
      <table
        aria-rowcount={virtual ? rows.length + 1 : undefined}
        className="w-full border-collapse text-control-font-size"
      >
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 z-10 bg-muted">
          <tr>
            {columns.map((column) => {
              const active = sort?.id === column.id ? sort.direction : null;
              const Arrow =
                active === 'asc' ? ArrowUp : active === 'desc' ? ArrowDown : ArrowUpDown;
              return (
                <th
                  key={column.id}
                  scope="col"
                  aria-sort={
                    active === 'asc' ? 'ascending' : active === 'desc' ? 'descending' : undefined
                  }
                  className={cn(
                    'h-11 px-4 text-caption font-semibold whitespace-nowrap text-muted-foreground',
                    column.numeric ? 'text-right' : 'text-left',
                    column.className,
                  )}
                >
                  {column.sortValue ? (
                    <button
                      type="button"
                      onClick={() => onSort(column.id)}
                      aria-label={undefined}
                      title={active === 'asc' ? sortLabels.desc : sortLabels.asc}
                      className={cn(
                        'inline-flex cursor-pointer items-center gap-1 rounded-sm hover:text-foreground',
                        column.numeric && 'flex-row-reverse',
                        focusRing,
                      )}
                    >
                      {column.header}
                      <Arrow aria-hidden className={cn('size-3.5', !active && 'opacity-40')} />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {padTop > 0 ? <tr aria-hidden style={{ height: padTop }} /> : null}
          {visible.map(({ row, index }) => {
            const key = rowKey(row);
            const selected = key === selectedKey;
            return (
              <tr
                key={key}
                aria-rowindex={virtual ? index + 2 : undefined}
                aria-selected={onRowClick ? selected : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onRowClick(row);
                        }
                      }
                    : undefined
                }
                className={cn(
                  'h-control-height border-t border-border',
                  onRowClick &&
                    'cursor-pointer hover:bg-muted focus-visible:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                  selected && 'bg-accent hover:bg-accent',
                )}
              >
                {columns.map((column) => (
                  <td
                    key={column.id}
                    className={cn(
                      'px-4 py-1.5',
                      column.numeric ? 'text-right whitespace-nowrap' : 'text-left',
                      column.className,
                    )}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            );
          })}
          {padBottom > 0 ? <tr aria-hidden style={{ height: padBottom }} /> : null}
        </tbody>
      </table>
    </div>
  );
}
