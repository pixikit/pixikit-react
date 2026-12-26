'use client';

import type { CSSProperties } from 'react';

export type ComparisonTableRow = {
  /** The feature name. */
  label: string;
  /** One value per plan column: true for a tick, false for a cross, or short text. */
  values: (boolean | string)[];
};

export type ComparisonTableGroup = {
  /** The group heading. */
  title: string;
  rows: ComparisonTableRow[];
};

export type ComparisonTableProps = {
  /** Plan names, one per value column. */
  columns?: string[];
  /** Groups of feature rows. A sample set shows when left out. */
  groups?: ComparisonTableGroup[];
  /** Heading of the feature column. */
  featuresLabel?: string;
  /** Widest the table grows, in px. */
  width?: number;
  /** Row height, in px. */
  rowHeight?: number;
  /** Width of each plan column, in px. */
  valueColumnWidth?: number;
  /** Space left and right inside each cell, in px. */
  cellPaddingX?: number;
  /** Corner radius of each group box, in px. */
  radius?: number;
  /** Space above and below each group heading, in px. */
  groupGap?: number;
  /** Text size, in px. */
  fontSize?: number;
  /** Line colour. */
  borderColor?: string;
  /** Text colour. */
  textColor?: string;
  /** Colour of the group headings. */
  mutedColor?: string;
  /** Colour of a tick. */
  yesColor?: string;
  /** Colour of a cross. */
  noColor?: string;
  /** Tick and cross size, in px. */
  iconSize?: number;
  /** `boxed` sets each mark in a small tinted square, `plain` shows the mark alone. */
  iconStyle?: 'boxed' | 'plain';
  /** Small dots at the four corners of the header row. */
  headerDots?: boolean;
  /** Dot size, in px. */
  dotSize?: number;
  /** Fading lines on both sides of each group heading. */
  titleLines?: boolean;
  /** Index of a plan column to tint; -1 tints none. */
  highlightColumn?: number;
  /** Tints the row under the pointer. */
  highlightOnHover?: boolean;
  /** Tint colour for the highlighted column and the hovered row. */
  highlightColor?: string;
  /** Tints every other row. */
  striped?: boolean;
  /** Keeps the header row in view while the page scrolls. */
  stickyHeader?: boolean;
  /** Name of the table, read by screen readers. */
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: '@container mx-auto block w-full',
  header: 'relative grid [grid-template-columns:var(--pk-ct-grid)] @max-[30rem]:[grid-template-columns:repeat(var(--pk-ct-count),minmax(0,1fr))] items-center border-0 border-y border-solid bg-[var(--card)] font-semibold data-[sticky=true]:sticky data-[sticky=true]:top-0 data-[sticky=true]:z-10',
  dot: 'pointer-events-none absolute rounded-full',
  head: 'min-w-0 break-words px-[var(--pk-ct-pad)] text-center first:text-left @max-[30rem]:px-1.5 @max-[30rem]:first:sr-only',
  title: 'flex items-center justify-center gap-3 font-medium',
  line: 'h-px flex-1',
  mark: 'size-1 shrink-0 rounded-full',
  group: 'overflow-hidden border border-solid bg-[var(--card)]',
  row: 'grid [grid-template-columns:var(--pk-ct-grid)] @max-[30rem]:[grid-template-columns:repeat(var(--pk-ct-count),minmax(0,1fr))] items-stretch border-0 border-solid transition-colors duration-200 data-[divided=true]:border-b data-[striped=true]:bg-[var(--pk-ct-tint)] data-[hover=true]:hover:bg-[var(--pk-ct-tint)] motion-reduce:transition-none',
  label: 'flex min-w-0 items-center px-[var(--pk-ct-pad)] @max-[30rem]:col-span-full @max-[30rem]:pt-3',
  cell: 'flex min-w-0 items-center justify-center px-[var(--pk-ct-pad)] text-center @max-[30rem]:px-1.5 @max-[30rem]:py-2.5 data-[tint=true]:bg-[var(--pk-ct-tint)]',
  icon: 'inline-flex items-center justify-center rounded-md',
  sr: 'sr-only',
};

const SAMPLE: ComparisonTableGroup[] = [
  {
    title: 'Library',
    rows: [
      { label: 'Core icon set', values: [true, true, true] },
      { label: 'Every style and weight', values: [false, true, true] },
      { label: 'Animated versions', values: [false, true, true] },
    ],
  },
  {
    title: 'Workflow',
    rows: [
      { label: 'Design tool plugin', values: [true, true, true] },
      { label: 'Shared team collections', values: [false, false, true] },
      { label: 'Seats', values: ['1', '1', 'Up to 20'] },
    ],
  },
];

const Tick = ({ size }: { size: number }) => (
  <svg viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const Cross = ({ size }: { size: number }) => (
  <svg viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </svg>
);

/** A plan comparison table: a header of plans over grouped rows of ticks, crosses and short values. */
export function ComparisonTable({
  columns = ['Free', 'Pro', 'Team'],
  groups = SAMPLE,
  featuresLabel = 'Features',
  width = 1200,
  rowHeight = 55,
  valueColumnWidth = 117,
  cellPaddingX = 20,
  radius = 20,
  groupGap = 20,
  fontSize = 15,
  borderColor = 'var(--border)',
  textColor = 'var(--foreground)',
  mutedColor = 'var(--muted-foreground)',
  yesColor = '#22c55e',
  noColor = '#ef4444',
  iconSize = 24,
  iconStyle = 'boxed',
  headerDots = true,
  dotSize = 3,
  titleLines = true,
  highlightColumn = -1,
  highlightOnHover = false,
  highlightColor = 'var(--muted)',
  striped = false,
  stickyHeader = false,
  ariaLabel = 'Plan comparison',
  className = '',
  style,
}: ComparisonTableProps) {
  const grid = { ['--pk-ct-grid' as string]: `minmax(8rem, 1fr) repeat(${columns.length}, minmax(48px, ${valueColumnWidth}px))`, ['--pk-ct-count' as string]: columns.length };
  const glyph = Math.round(iconSize * (iconStyle === 'boxed' ? 0.6 : 0.8));

  return (
    <div
      role="table"
      aria-label={ariaLabel}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={{ maxWidth: width, fontSize, color: textColor, ['--pk-ct-tint' as string]: highlightColor, ['--pk-ct-pad' as string]: `${cellPaddingX}px`, ...style }}
    >
      <div role="rowgroup">
        <div role="row" data-sticky={stickyHeader} className={S.header} style={{ ...grid, minHeight: rowHeight, borderColor }}>
          <span role="columnheader" className={S.head}>
            {featuresLabel}
          </span>
          {columns.map((column) => (
            <span key={column} role="columnheader" className={S.head}>
              {column}
            </span>
          ))}
          {headerDots &&
            [
              { top: 0, left: 0 },
              { top: 0, right: 0 },
              { bottom: 0, left: 0 },
              { bottom: 0, right: 0 },
            ].map((spot, index) => (
              <span key={index} aria-hidden="true" className={S.dot} style={{ ...spot, width: dotSize, height: dotSize, margin: -(dotSize + 1) / 2, backgroundColor: textColor }} />
            ))}
        </div>
      </div>
      {groups.map((group, g) => (
        <div key={g} role="rowgroup">
          <div role="row" className={S.title} style={{ margin: `${groupGap}px 0`, color: mutedColor }}>
            {titleLines && <span aria-hidden="true" className={S.line} style={{ backgroundImage: `linear-gradient(to left, ${borderColor}, transparent)` }} />}
            {titleLines && <span aria-hidden="true" className={S.mark} style={{ backgroundColor: mutedColor }} />}
            <span role="columnheader" aria-colspan={columns.length + 1}>
              {group.title}
            </span>
            {titleLines && <span aria-hidden="true" className={S.mark} style={{ backgroundColor: mutedColor }} />}
            {titleLines && <span aria-hidden="true" className={S.line} style={{ backgroundImage: `linear-gradient(to right, ${borderColor}, transparent)` }} />}
          </div>
          <div className={S.group} style={{ borderRadius: radius, borderColor }}>
            {group.rows.map((row, r) => (
              <div
                key={r}
                role="row"
                data-divided={r < group.rows.length - 1}
                data-striped={striped && r % 2 === 1}
                data-hover={highlightOnHover}
                className={S.row}
                style={{ ...grid, minHeight: rowHeight, borderColor }}
              >
                <span role="rowheader" className={S.label}>
                  {row.label}
                </span>
                {columns.map((column, c) => {
                  const value = row.values[c];
                  const yes = value === true;
                  const color = yes ? yesColor : noColor;
                  return (
                    <span key={column} role="cell" data-tint={c === highlightColumn} className={S.cell}>
                      {typeof value === 'string' ? (
                        value
                      ) : (
                        <>
                          <span
                            aria-hidden="true"
                            className={S.icon}
                            style={{ width: iconSize, height: iconSize, color, backgroundColor: iconStyle === 'boxed' ? `color-mix(in srgb, ${color} 14%, transparent)` : undefined }}
                          >
                            {yes ? <Tick size={glyph} /> : <Cross size={glyph} />}
                          </span>
                          <span className={S.sr}>{yes ? 'Included' : 'Not included'}</span>
                        </>
                      )}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
