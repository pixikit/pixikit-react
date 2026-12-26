'use client';

import './table.css';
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
  root: 'pk-table',
  caption: 'pk-table__caption',
  frame: 'pk-table__frame',
  table: 'pk-table__table',
  head: 'pk-table__head',
  th: 'pk-table__th',
  body: 'pk-table__body',
  foot: 'pk-table__foot',
  row: 'pk-table__row',
  open: 'pk-table__open',
  td: 'pk-table__td',
  label: 'pk-table__label',
  value: 'pk-table__value',
  note: 'pk-table__note',
  total: 'pk-table__total',
  empty: 'pk-table__empty',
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
