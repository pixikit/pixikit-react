'use client';

import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';

export type YearChartProps = {
  /** One entry per day with activity: its date as YYYY-MM-DD and its count. Days left out count as 0. */
  days?: { date: string; count: number }[];
  /** Days that carry a node over their cell, such as a gem. A label replaces the count in the tooltip, and `state` draws a solid or dashed ring on the cell, for example for a day that was kept but had no activity. */
  marks?: { date: string; node?: ReactNode; label?: string; state?: 'ring' | 'dashed' }[];
  /** The last day shown, as YYYY-MM-DD. Defaults to the latest day in `days`. */
  endDate?: string;
  /** How many weeks the wide layout shows. */
  weeks?: number;
  /** How many weeks the narrow layout shows. */
  narrowWeeks?: number;
  /** The day each week column starts on. */
  weekStart?: 'sunday' | 'monday';
  /** The counts where the four darker shades start. */
  levels?: number[];
  /** Colour of the darkest shade. */
  color?: string;
  /** Colour of a day with no activity. */
  emptyColor?: string;
  /** The widest a day cell gets, in px. Cells shrink with the container. */
  cellSize?: number;
  /** The gap between cells, in px. */
  gap?: number;
  /** Shows the month names above the grid. */
  showMonths?: boolean;
  /** Shows Mon, Wed and Fri beside the grid. */
  showDays?: boolean;
  /** Shows the Less to More legend. */
  showLegend?: boolean;
  /** The word before the legend swatches. */
  lessLabel?: string;
  /** The word after the legend swatches. */
  moreLabel?: string;
  /** Turns a day's count into the words in the tooltip and the day's label. */
  formatCount?: (count: number) => string;
  /** The language of the month, weekday and date names. */
  locale?: string;
  /** The name of the chart for screen readers. */
  label?: string;
  className?: string;
};

const DAY = 86400000;

const S = {
  root: '@container relative flex w-full min-w-0 flex-col gap-3.5 text-[color:var(--foreground)]',
  wide: 'grid w-fit max-w-full select-none items-center @max-[600px]:hidden',
  narrow: 'hidden w-fit max-w-full select-none items-center @max-[600px]:grid',
  colLabel: 'h-3.5 min-w-0 overflow-visible whitespace-nowrap text-left text-[11px] font-semibold leading-none text-[color:var(--muted-foreground)]',
  rowLabel: 'pr-1.5 text-left text-[11px] font-semibold leading-none text-[color:var(--muted-foreground)]',
  day: 'relative block aspect-square min-w-0 cursor-default appearance-none rounded-[24%] border-0 p-0 outline-none hover:z-[5] hover:outline hover:outline-2 hover:outline-offset-1 hover:outline-[var(--foreground)] focus-visible:z-[5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)] data-[mark=true]:z-[4] data-[state]:before:pointer-events-none data-[state]:before:absolute data-[state]:before:inset-0 data-[state]:before:rounded-[inherit] data-[state]:before:border-2 data-[state]:before:border-solid data-[state]:before:border-[var(--pk-yc-color)] data-[state]:before:content-[\'\'] data-[state=dashed]:before:border-dashed',
  future: 'invisible',
  node: 'pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center',
  tip: 'pointer-events-none absolute z-20 -mt-2 flex -translate-x-1/2 -translate-y-full flex-col gap-0.5 whitespace-nowrap rounded-md border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] px-3 py-2 text-[13px] leading-[18px] text-[color:var(--popover-foreground,var(--foreground))] shadow-[0_12px_32px_-8px_rgb(0_0_0/0.25)]',
  tipTitle: 'font-semibold',
  tipBody: 'text-[color:var(--muted-foreground)]',
  foot: 'flex flex-wrap items-center justify-end gap-3',
  legend: 'flex items-center gap-1.5 text-[11px] font-semibold text-[color:var(--muted-foreground)]',
  swatch: 'size-3.5 rounded-[4px]',
};

const parse = (value: string) => {
  const [y, m, d] = value.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
};
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

function sample() {
  const out: { date: string; count: number }[] = [];
  const end = parse('2026-12-20');
  let seed = 7;
  for (let i = 0; i < 365; i += 1) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const r = (seed % 1000) / 1000;
    if (r < 0.28) continue;
    out.push({ date: iso(end - i * DAY), count: r < 0.55 ? 1 + (seed % 2) : r < 0.78 ? 3 + (seed % 3) : r < 0.93 ? 6 + (seed % 4) : 10 + (seed % 4) });
  }
  return out;
}

const DEFAULT_DAYS = sample();

const defaultCount = (count: number) => (count === 0 ? 'No activity' : count === 1 ? '1 activity' : `${count} activities`);

type Tip = { date: string; x: number; y: number };

/** A year of days as a grid of weeks: five shades by count, month and weekday labels, a tooltip, optional marked days that carry a node, and a short layout on narrow containers. */
export function YearChart({
  days = DEFAULT_DAYS,
  marks = [],
  endDate,
  weeks = 53,
  narrowWeeks = 17,
  weekStart = 'sunday',
  levels = [1, 3, 6, 10],
  color = 'var(--primary)',
  emptyColor = 'var(--muted)',
  cellSize = 24,
  gap = 4,
  showMonths = true,
  showDays = true,
  showLegend = true,
  lessLabel = 'Less',
  moreLabel = 'More',
  formatCount = defaultCount,
  locale = 'en-US',
  label = 'Activity in the last year',
  className,
}: YearChartProps) {
  const root = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const [roving, setRoving] = useState<string | null>(null);

  const counts = useMemo(() => new Map(days.map((day) => [day.date, day.count])), [days]);
  const markOf = useMemo(() => new Map(marks.map((mark) => [mark.date, mark])), [marks]);
  const end = endDate ? parse(endDate) : days.length ? Math.max(...days.map((day) => parse(day.date))) : null;
  const fmt = useMemo(
    () => ({
      month: new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }),
      full: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
    }),
    [locale],
  );

  const shades = [0, 1, 2, 3, 4].map((step) => (step === 0 ? emptyColor : step === 4 ? color : `color-mix(in oklab, ${color} ${[0, 30, 52, 76][step]}%, ${emptyColor})`));
  const shade = (count: number) => shades[count <= 0 ? 0 : Math.min(4, levels.filter((from) => count >= from).length)];

  if (end === null) return <div ref={root} data-slot="year-chart" className={[S.root, className].filter(Boolean).join(' ')} />;

  const startOffset = weekStart === 'monday' ? (new Date(end).getUTCDay() + 6) % 7 : new Date(end).getUTCDay();
  const lastWeek = end - startOffset * DAY;
  const dayName = (count: number, date: string) => {
    const mark = markOf.get(date);
    return mark?.label ? `${mark.label}, ${formatCount(count)}` : formatCount(count);
  };

  const show = (element: HTMLElement, date: string) => {
    const el = root.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const c = element.getBoundingClientRect();
    const k = el.offsetWidth / (r.width || 1);
    const half = 95;
    setTip({ date, x: Math.min(Math.max((c.left + c.width / 2 - r.left) * k, half), el.offsetWidth - half), y: (c.top - r.top) * k });
  };

  const grid = (count: number, narrow: boolean) => {
    const first = lastWeek - (count - 1) * 7 * DAY;
    const tab = roving && parse(roving) >= first && parse(roving) <= end ? roving : iso(end);
    const cells: ReactNode[] = [];
    if (showMonths) {
      cells.push(<span key="corner" />);
      let last = -1;
      let lastAt = -9;
      for (let w = 0; w < count; w += 1) {
        const month = new Date(first + (w * 7 + 6) * DAY).getUTCMonth();
        const named = month !== last && w < count - 1 && w - lastAt > 2;
        cells.push(
          <span key={`m${w}`} className={S.colLabel} aria-hidden="true">
            {named ? fmt.month.format(first + (w * 7 + 6) * DAY) : ''}
          </span>,
        );
        if (named) lastAt = w;
        if (named || last < 0) last = month;
      }
    }
    for (let d = 0; d < 7; d += 1) {
      const named = weekStart === 'monday' ? d % 2 === 0 && d < 5 : d % 2 === 1 && d < 6;
      if (showDays)
        cells.push(
          <span key={`d${d}`} className={S.rowLabel} aria-hidden="true">
            {named ? fmt.weekday.format(first + d * DAY) : ''}
          </span>,
        );
      for (let w = 0; w < count; w += 1) {
        const time = first + (w * 7 + d) * DAY;
        if (time > end) {
          cells.push(<span key={`${w}-${d}`} className={S.future} aria-hidden="true" />);
          continue;
        }
        const date = iso(time);
        const n = counts.get(date) ?? 0;
        const mark = markOf.get(date);
        cells.push(
          <button
            key={`${w}-${d}`}
            type="button"
            data-date={date}
            data-mark={mark ? 'true' : undefined}
            data-state={mark?.state}
            tabIndex={date === tab ? 0 : -1}
            aria-label={`${fmt.full.format(time)}: ${dayName(n, date)}`}
            className={S.day}
            style={{ background: shade(n), '--pk-yc-color': color } as CSSProperties}
            onPointerEnter={(event) => show(event.currentTarget, date)}
            onFocus={(event) => show(event.currentTarget, date)}
            onBlur={() => setTip(null)}
          >
            {mark?.node && <span className={S.node}>{mark.node}</span>}
          </button>,
        );
      }
    }
    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      const delta = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[event.key];
      const current = (event.target as HTMLElement).getAttribute('data-date');
      if (!current) return;
      let next: number;
      if (event.key === 'Home') next = first;
      else if (event.key === 'End') next = end;
      else if (delta !== undefined) next = Math.min(end, Math.max(first, parse(current) + delta * DAY));
      else return;
      event.preventDefault();
      const date = iso(next);
      setRoving(date);
      event.currentTarget.querySelector<HTMLElement>(`[data-date="${date}"]`)?.focus();
    };
    return (
      <div
        className={narrow ? S.narrow : S.wide}
        role="group"
        aria-label={label}
        style={{ gridTemplateColumns: `${showDays ? 'auto ' : ''}repeat(${count}, minmax(0, ${cellSize}px))`, gap }}
        onKeyDown={onKeyDown}
        onPointerLeave={() => setTip(null)}
      >
        {cells}
      </div>
    );
  };

  const tipCount = tip ? counts.get(tip.date) ?? 0 : 0;
  const tipMark = tip ? markOf.get(tip.date) : undefined;

  return (
    <div ref={root} data-slot="year-chart" className={[S.root, className].filter(Boolean).join(' ')}>
      {grid(weeks, false)}
      {grid(Math.min(weeks, narrowWeeks), true)}
      {showLegend && (
        <div className={S.foot}>
          <span className={S.legend} aria-hidden="true">
            {lessLabel}
            {shades.map((background, i) => (
              <span key={i} className={S.swatch} style={{ background }} />
            ))}
            {moreLabel}
          </span>
        </div>
      )}
      {tip && (
        <div aria-hidden="true" className={S.tip} style={{ left: tip.x, top: tip.y }}>
          <span className={S.tipTitle}>{tipMark?.label ?? formatCount(tipCount)}</span>
          <span className={S.tipBody}>{fmt.full.format(parse(tip.date))}</span>
        </div>
      )}
    </div>
  );
}
