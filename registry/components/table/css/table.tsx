'use client';

import './table.css';
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ScrollArea } from '@/components/pixikit/scroll-area';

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
  view: 'pk-table__view',
  fadeLeft: 'pk-table__frame--fade-left',
  fadeRight: 'pk-table__frame--fade-right',
  table: 'pk-table__table',
  head: 'pk-table__head',
  th: 'pk-table__th',
  row: 'pk-table__row',
  td: 'pk-table__td',
  note: 'pk-table__note',
  total: 'pk-table__total',
  empty: 'pk-table__empty',
};

/** A semantic data table with fixed columns, two densities, a sticky header and clickable rows; it scrolls sideways with faded edges when it is wider than its frame. */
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
  const captionId = useId();
  const frame = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLTableSectionElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const [stuck, setStuck] = useState(false);

  const measure = useCallback(() => {
    const el = frame.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === 'rtl';
    const travel = Math.abs(el.scrollLeft);
    const hasStart = travel > 1;
    const hasEnd = travel + el.clientWidth < el.scrollWidth - 1;
    const next = { left: rtl ? hasEnd : hasStart, right: rtl ? hasStart : hasEnd };
    setEdges((prev) => (prev.left === next.left && prev.right === next.right ? prev : next));
  }, []);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    measure();
    return () => ro.disconnect();
  }, [measure, columns, rows]);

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

  const onKey = (event: KeyboardEvent<HTMLTableRowElement>, row: TableRow, index: number) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onRowClick?.(row, index);
    }
  };

  const scrollable = edges.left || edges.right;

  const hasCaption = !!caption;

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    if (scrollable) {
      el.setAttribute('role', 'region');
      el.tabIndex = 0;
    }
    if (scrollable && hasCaption) el.setAttribute('aria-labelledby', captionId);
    return () => {
      el.removeAttribute('role');
      el.removeAttribute('tabindex');
      el.removeAttribute('aria-labelledby');
    };
  }, [scrollable, hasCaption, captionId]);

  const frameClass = [S.frame, edges.left && S.fadeLeft, edges.right && S.fadeRight].filter(Boolean).join(' ');

  return (
    <div data-slot="table" className={[S.root, className].filter(Boolean).join(' ')}>
      <ScrollArea orientation="horizontal" className={frameClass} viewportClassName={S.view} viewportRef={frame} onScroll={measure}>
        <table className={S.table}>
          {caption != null && (
            <caption id={captionId} className={S.caption}>
              {caption}
            </caption>
          )}
          <thead ref={head} className={S.head}>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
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
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={keyOf(row, index)}
                data-action={onRowClick ? true : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                onClick={onRowClick ? () => onRowClick(row, index) : undefined}
                onKeyDown={onRowClick ? (event) => onKey(event, row, index) : undefined}
                className={S.row}
              >
                {columns.map((column) => (
                  <td key={column.key} data-align={column.align ?? 'start'} data-density={density} data-highlight={column.highlight || undefined} className={S.td}>
                    {column.render ? column.render(row) : (row[column.key] as ReactNode)}
                    {column.note?.(row) != null && <span className={S.note}>{column.note(row)}</span>}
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
            <tfoot>
              <tr className={S.total}>
                {columns.map((column) => (
                  <td key={column.key} data-align={column.align ?? 'start'} data-density={density} data-highlight={column.highlight || undefined} className={S.td}>
                    {column.render ? column.render(totalRow) : (totalRow[column.key] as ReactNode)}
                    {column.note?.(totalRow) != null && <span className={S.note}>{column.note(totalRow)}</span>}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </ScrollArea>
    </div>
  );
}
