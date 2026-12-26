'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export type TableRow = Record<string, unknown>;

export type TableColumn = {
  /** The row field this column reads; also the column's React key. */
  key: string;
  /** The text or node in the header cell. */
  header: ReactNode;
  /** Where the cell content sits. Default `start`. */
  align?: 'start' | 'center' | 'end';
  /** A CSS width for the column, such as `120px` or `30%`. */
  width?: string | number;
  /** Draws the cell from the row; the default prints the field. */
  render?: (row: TableRow) => ReactNode;
  /** A small line under the value of each cell, such as a unit or a remark. Return nothing for a cell without one. */
  note?: (row: TableRow) => ReactNode;
  /** Tints the whole column, header included, to set it apart. */
  highlight?: boolean;
};

export type TableProps = {
  /** The columns, in order. */
  columns: TableColumn[];
  /** The data, one object per row. */
  rows: TableRow[];
  /** The row field that names a row, or a function that returns its name. Default: the row's place in the list. */
  rowKey?: string | ((row: TableRow, index: number) => string);
  /** How much room the cells have. */
  density?: 'compact' | 'normal';
  /** Keeps the header in view while the page scrolls past the table. */
  stickyHeader?: boolean;
  /** Called when a row is clicked or chosen with Enter or Space; rows then get hover and keyboard focus. */
  onRowClick?: (row: TableRow, index: number) => void;
  /** A closing row in bold, drawn with the same columns; it is a footer row of the table. */
  totalRow?: TableRow;
  /** Shown in place of the rows when there are none. */
  empty?: ReactNode;
  /** A title for the table, shown above it and read by screen readers. */
  caption?: ReactNode;
  className?: string;
};

const S = {
  root: 'relative w-full min-w-0',
  caption: 'group-data-[stack=true]/table:block caption-top px-4 pb-3 pt-4 text-start text-sm font-medium text-[color:var(--foreground)]',
  frame: 'group/table w-full overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[var(--background)]',
  table: 'group-data-[stack=true]/table:block w-full border-collapse tabular-nums text-start text-sm text-[color:var(--foreground)]',
  head: 'relative z-[1] group-data-[stack=true]/table:sr-only',
  th: 'text-start whitespace-nowrap bg-[var(--muted)] font-medium text-[color:var(--muted-foreground)] data-[highlight=true]:bg-[color-mix(in_oklab,var(--primary)_14%,var(--muted))] data-[highlight=true]:text-[color:var(--foreground)] transition-shadow duration-150 data-[align=center]:text-center data-[align=end]:text-end data-[density=compact]:px-3 data-[density=compact]:py-2 data-[density=compact]:text-xs data-[density=normal]:px-4 data-[density=normal]:py-3 data-[density=normal]:text-xs data-[stuck=true]:shadow-[0_1px_0_var(--border),0_8px_12px_-8px_rgb(0_0_0/0.2)] motion-reduce:transition-none',
  body: 'group-data-[stack=true]/table:block',
  foot: 'group-data-[stack=true]/table:block',
  row: 'group-data-[stack=true]/table:block group-data-[stack=true]/table:py-1.5 border-t border-solid border-[var(--border)] transition-colors duration-150 first:border-t-0 data-[action=true]:cursor-pointer data-[action=true]:hover:bg-[var(--muted)] data-[action=true]:active:bg-[color-mix(in_oklab,var(--muted)_80%,var(--foreground))] has-[[data-open-row]:focus-visible]:ring-2 has-[[data-open-row]:focus-visible]:ring-inset has-[[data-open-row]:focus-visible]:ring-[var(--ring)] motion-reduce:transition-none',
  note: 'block text-xs font-normal text-[color:var(--muted-foreground)]',
  total: 'group-data-[stack=true]/table:block group-data-[stack=true]/table:py-1.5 border-t border-solid border-[var(--border)] bg-[var(--muted)] font-semibold',
  open: 'sr-only',
  td: 'group-data-[stack=true]/table:flex group-data-[stack=true]/table:justify-between group-data-[stack=true]/table:gap-4 group-data-[stack=true]/table:whitespace-normal group-data-[stack=true]/table:!px-4 group-data-[stack=true]/table:!py-1 group-data-[stack=true]/table:first:font-medium relative whitespace-nowrap data-[highlight=true]:bg-[color-mix(in_oklab,var(--primary)_6%,transparent)] data-[align=center]:text-center data-[align=end]:text-end data-[density=compact]:px-3 data-[density=compact]:py-1.5 data-[density=normal]:px-4 data-[density=normal]:py-3',
  label: 'hidden shrink-0 text-[color:var(--muted-foreground)] group-data-[stack=true]/table:block',
  value: 'contents group-data-[stack=true]/table:block group-data-[stack=true]/table:min-w-0 group-data-[stack=true]/table:text-end group-data-[stack=true]/table:[overflow-wrap:anywhere]',
  empty: 'group-data-[stack=true]/table:block px-4 py-10 text-center text-sm text-[color:var(--muted-foreground)]',
};

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** A semantic data table with fixed columns, two densities, a sticky header and clickable rows; rows stack into labelled lines when the columns do not fit. */
export function Table({
  columns,
  rows,
  rowKey,
  density = 'normal',
  stickyHeader = false,
  onRowClick,
  totalRow,
  empty,
  caption,
  className,
}: TableProps) {
  const frame = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLTableSectionElement>(null);
  const [stuck, setStuck] = useState(false);

  const fit = useCallback(() => {
    const el = frame.current;
    const table = el?.firstElementChild;
    if (!el || !(table instanceof HTMLElement)) return;
    el.dataset.stack = 'false';
    el.dataset.stack = String(table.offsetWidth > el.clientWidth + 1);
  }, []);

  useIsoLayoutEffect(fit, [fit, columns, rows, totalRow, density]);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    let width = -1;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);

  useEffect(() => {
    const el = frame.current;
    const bar = head.current;
    if (!stickyHeader || !el || !bar) return;
    let raf = 0;
    const place = () => {
      raf = 0;
      const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sticky-top')) || 0;
      const box = el.getBoundingClientRect();
      const room = el.scrollHeight - bar.offsetTop - bar.offsetHeight;
      const shift = Math.min(Math.max(top - box.top - bar.offsetTop, 0), Math.max(room, 0));
      bar.style.transform = shift > 0 ? `translateY(${shift}px)` : '';
      setStuck(shift > 0);
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(place);
    };
    place();
    window.addEventListener('scroll', queue, { passive: true, capture: true });
    window.addEventListener('resize', queue);
    return () => {
      window.removeEventListener('scroll', queue, true);
      window.removeEventListener('resize', queue);
      cancelAnimationFrame(raf);
      bar.style.transform = '';
    };
  }, [stickyHeader, rows.length]);

  const keyOf = (row: TableRow, index: number) =>
    typeof rowKey === 'function' ? rowKey(row, index) : rowKey ? String(row[rowKey]) : String(index);

  const nameOf = (row: TableRow, index: number) => {
    const value = row[columns[0]?.key ?? ''];
    return typeof value === 'string' || typeof value === 'number' ? String(value) : String(index + 1);
  };

  const cell = (column: TableColumn, row: TableRow, place: number) => {
    const note = column.note?.(row);
    return (
      <>
        {place > 0 && <span className={S.label}>{column.header}</span>}
        <div className={S.value}>
          {column.render ? column.render(row) : (row[column.key] as ReactNode)}
          {note != null && <span className={S.note}>{note}</span>}
        </div>
      </>
    );
  };

  return (
    <div data-slot="table" className={[S.root, className].filter(Boolean).join(' ')}>
      <div ref={frame} className={S.frame}>
        <table role="table" className={S.table}>
          {caption != null && (
            <caption className={S.caption}>{caption}</caption>
          )}
          <thead ref={head} role="rowgroup" className={S.head}>
            <tr role="row">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  role="columnheader"
                  data-align={column.align ?? 'start'}
                  data-density={density}
                  data-stuck={stuck}
                  data-highlight={column.highlight || undefined}
                  className={S.th}
                  style={column.width != null ? { width: column.width } : undefined}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup" className={S.body}>
            {rows.map((row, index) => (
              <tr
                key={keyOf(row, index)}
                role="row"
                data-action={onRowClick ? true : undefined}
                onClick={onRowClick ? () => onRowClick(row, index) : undefined}
                className={S.row}
              >
                {columns.map((column, place) => (
                  <td key={column.key} role="cell" data-align={column.align ?? 'start'} data-density={density} data-highlight={column.highlight || undefined} className={S.td}>
                    {onRowClick && place === 0 && <button type="button" data-open-row="" aria-label={nameOf(row, index)} className={S.open} />}
                    {cell(column, row, place)}
                  </td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && empty != null && (
              <tr>
                <td colSpan={columns.length} className={S.empty}>
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
          {totalRow && (
            <tfoot role="rowgroup" className={S.foot}>
              <tr role="row" className={S.total}>
                {columns.map((column, place) => (
                  <td key={column.key} role="cell" data-align={column.align ?? 'start'} data-density={density} data-highlight={column.highlight || undefined} className={S.td}>
                    {cell(column, totalRow, place)}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
