'use client';

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';

export type ForecastChartProps = {
  /** The line up to today, oldest first. Its last point is today. */
  history?: { date: string; value: number }[];
  /** The dashed line after today. `low` and `high` shade the range it is likely to stay between; leave them out for no range. */
  forecast?: { date: string; value: number; low?: number; high?: number }[];
  /** A second dashed line after today, such as the same plan with a change. */
  compare?: { label: string; data: { date: string; value: number }[] };
  /** Dates on the forecast that get a ring and a label above the line. */
  marks?: { date: string; label: string; tone?: 'positive' | 'negative' | 'neutral' }[];
  /** A level to reach: a line across the chart with its label above it. */
  target?: { label: string; value: number };
  /** Formats a value in the tooltip and the screen reader table. */
  valueFormat?: (value: number) => string;
  /** Height in px; a narrow container draws it a quarter shorter. The width fills the container. */
  height?: number;
  /** Colour of the line and the range. */
  color?: string;
  /** Colour of the second line. */
  compareColor?: string;
  /** The name of today's point on the axis. */
  todayLabel?: string;
  /** The name of the line up to today. */
  historyLabel?: string;
  /** The name of the dashed line. */
  forecastLabel?: string;
  /** The name of the shaded range. */
  rangeLabel?: string;
  /** The language of the dates and numbers. */
  locale?: string;
  /** The name of the chart for screen readers. */
  label?: string;
  className?: string;
};

type Row = { date: string; kind: 'past' | 'today' | 'future'; value: number; low: number; high: number; other?: number };

const S = {
  root: 'relative block w-full min-w-0 select-none text-[color:var(--foreground)]',
  frame: 'relative',
  svg: 'block overflow-visible rounded-md outline-none [touch-action:pan-y] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ring)]',
  tick: 'fill-[var(--muted-foreground)] text-[11px] tabular-nums',
  mark: 'text-[11px] font-medium tabular-nums',
  tip: 'pointer-events-none absolute z-10 min-w-[9rem] -translate-y-1/2 translate-x-3.5 rounded-lg border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] px-3 py-2 text-xs text-[color:var(--popover-foreground,var(--foreground))] opacity-0 shadow-[0_8px_24px_-8px_rgb(0_0_0/0.2)] transition-opacity duration-150 data-[flip=true]:-translate-x-[calc(100%+0.875rem)] data-[on=true]:opacity-100 motion-reduce:transition-none',
  tipHead: 'mb-1.5 font-medium',
  tipRow: 'grid grid-cols-[auto_auto_1fr] items-center gap-x-2 py-0.5',
  dot: 'size-2 shrink-0 rounded-full',
  tipName: 'whitespace-nowrap text-[color:var(--muted-foreground)]',
  tipValue: 'whitespace-nowrap pl-3 text-right font-medium tabular-nums',
  legend: 'm-0 mt-3 flex list-none flex-wrap justify-center gap-x-4 gap-y-1.5 p-0 text-xs text-[color:var(--muted-foreground)]',
  legendItem: 'inline-flex items-center gap-1.5',
  key: 'inline-block h-0 w-5 border-0 border-t-2 border-solid border-[var(--pk-fc-color)] data-[k=dash]:border-dashed data-[k=more]:border-dashed data-[k=more]:border-[var(--pk-fc-more)] data-[k=band]:h-2.5 data-[k=band]:w-5 data-[k=band]:rounded-[3px] data-[k=band]:border-0 data-[k=band]:bg-[color-mix(in_oklab,var(--pk-fc-color)_22%,transparent)]',
  sr: 'sr-only',
};

const DAY = 86400000;
const parse = (value: string) => {
  const [y, m, d] = value.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
};

const DEFAULT_HISTORY = [
  { date: '2026-09-30', value: 4120 },
  { date: '2026-10-31', value: 4560 },
  { date: '2026-11-30', value: 5140 },
  { date: '2026-12-24', value: 5480 },
];
const DEFAULT_FORECAST = [
  { date: '2027-01-31', value: 5900, low: 5750, high: 6050 },
  { date: '2027-02-28', value: 6380, low: 6050, high: 6720 },
  { date: '2027-03-31', value: 6860, low: 6300, high: 7450 },
  { date: '2027-04-30', value: 7340, low: 6520, high: 8200 },
  { date: '2027-05-31', value: 7820, low: 6700, high: 9000 },
  { date: '2027-06-30', value: 8300, low: 6900, high: 9800 },
];

function niceTicks(lo: number, hi: number, want: number) {
  const raw = Math.max(1, hi - lo) / want;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * mag >= raw) ?? 10) * mag;
  const out: number[] = [];
  for (let v = Math.floor(lo / step) * step; v <= Math.ceil(hi / step) * step + step / 2; v += step) out.push(Math.round(v / step) * step);
  return out;
}

const trace = (points: [number, number][]) => points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ');

const BREAK = 520;
const TOP = 26;
const BOTTOM = 28;
const RIGHT = 12;

/** A line of what happened up to today, a dashed line after it with a range that widens, a Today marker, labelled points, and a tooltip that follows the pointer or the arrow keys. */
export function ForecastChart({
  history = DEFAULT_HISTORY,
  forecast = DEFAULT_FORECAST,
  compare,
  marks = [],
  target,
  valueFormat,
  height = 320,
  color = 'var(--primary)',
  compareColor = 'var(--success, oklch(0.6 0.15 155))',
  todayLabel = 'Today',
  historyLabel = 'Balance',
  forecastLabel = 'Forecast',
  rangeLabel = 'Likely range',
  locale = 'en-US',
  label = 'Forecast chart',
  className,
}: ForecastChartProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setW(el.clientWidth));
    observer.observe(el);
    setW(el.clientWidth);
    return () => observer.disconnect();
  }, []);

  const fmt = useMemo(() => valueFormat ?? new Intl.NumberFormat(locale).format, [valueFormat, locale]);
  const tickFmt = useMemo(() => new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format, [locale]);

  const rows = useMemo(() => {
    const other = new Map((compare?.data ?? []).map((p) => [p.date, p.value]));
    const out: Row[] = history.map((p, i) => ({ date: p.date, kind: i === history.length - 1 ? 'today' : 'past', value: p.value, low: p.value, high: p.value }));
    for (const p of forecast) out.push({ date: p.date, kind: 'future', value: p.value, low: p.low ?? p.value, high: p.high ?? p.value, other: other.get(p.date) });
    const today = out.find((r) => r.kind === 'today');
    if (today && compare) today.other = today.value;
    return out;
  }, [history, forecast, compare]);

  const ranged = forecast.some((p) => p.low !== undefined || p.high !== undefined);
  const narrow = w > 0 && w < BREAK;
  const H = narrow ? Math.round(height * 0.75) : height;
  const T = history.length - 1;
  const N = rows.length;
  const months = N > 1 ? (parse(rows[N - 1].date) - parse(rows[0].date)) / (DAY * 30) : 0;
  const gaps = rows.slice(1).flatMap((r, i) => (r.kind === 'today' || rows[i].kind === 'today' ? [] : [(parse(r.date) - parse(rows[i].date)) / DAY]));
  const monthly = gaps.length > 0 && Math.min(...gaps) >= 20;
  const dateText = useMemo(() => {
    const axis = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' });
    const year = new Intl.DateTimeFormat(locale, { year: '2-digit', timeZone: 'UTC' });
    const full = new Intl.DateTimeFormat(locale, { month: 'short', day: monthly ? undefined : 'numeric', year: 'numeric', timeZone: 'UTC' });
    return {
      // The first label of each new year carries the year.
      axis: (date: string, before?: string) => axis.format(parse(date)) + (months > 12 && before && before.slice(0, 4) !== date.slice(0, 4) ? ` '${year.format(parse(date))}` : ''),
      full: (date: string) => full.format(parse(date)),
    };
  }, [locale, monthly, months]);

  const lines = N === 0 ? null : (() => {
    const all = rows.flatMap((r) => [r.value, r.low, r.high, ...(r.other !== undefined ? [r.other] : [])]);
    if (target) all.push(target.value);
    const ticks = niceTicks(Math.min(...all), Math.max(...all), narrow ? 4 : 5);
    const lo = ticks[0];
    const max = ticks[ticks.length - 1];
    const left = Math.max(...ticks.map((t) => tickFmt(t).length)) * 6.6 + 16;
    const iw = Math.max(1, w - left - RIGHT);
    const ih = Math.max(1, H - TOP - BOTTOM);
    const bw = iw / N;
    const px = (i: number) => +(left + (i + 0.5) * bw).toFixed(2);
    const py = (v: number) => +(TOP + ih - ((v - lo) / (max - lo || 1)) * ih).toFixed(2);
    const from = Math.max(0, T);
    const fut = rows.slice(from).filter((r) => r.kind !== 'past');
    const index = (r: Row) => rows.indexOf(r);
    const past = T >= 0 ? trace(rows.slice(0, T + 1).map((r, i) => [px(i), py(r.value)])) : '';
    const fore = trace(fut.map((r) => [px(index(r)), py(r.value)]));
    const more = compare ? trace(fut.filter((r) => r.other !== undefined).map((r) => [px(index(r)), py(r.other as number)])) : '';
    const up = fut.map((r) => [px(index(r)), py(r.high)] as [number, number]);
    const dn = fut.map((r) => [px(index(r)), py(r.low)] as [number, number]).reverse();
    const band = ranged && fut.length > 1 ? `${trace(up)} ${dn.map((q) => `L${q[0]},${q[1]}`).join(' ')}Z` : '';
    const every = Math.max(1, Math.ceil((6.6 * 6 + 12) / bw));
    const axis = rows
      .map((r, i) => ({ x: px(i), date: r.date, today: r.kind === 'today', i }))
      .filter((a) => (T >= 0 ? a.i === T || (a.i - T) % every === 0 : a.i % every === 0))
      .map((a, k, kept) => ({ ...a, text: a.today ? todayLabel : dateText.axis(a.date, kept[k - 1]?.date) }));
    const pins = marks.flatMap((m) => {
      const i = rows.findIndex((r) => r.date === m.date);
      if (i < 0) return [];
      const y = py(rows[i].value);
      const tone = m.tone ?? 'neutral';
      return [{ x: px(i), y, ly: +(y - 12).toFixed(2), text: m.label, color: tone === 'positive' ? 'var(--success, oklch(0.6 0.15 155))' : tone === 'negative' ? 'var(--destructive, oklch(0.58 0.2 27))' : 'var(--foreground)' }];
    });
    return { ticks, left, bw, px, py, past, fore, more, band, axis, pins, bottom: TOP + ih, goal: target ? py(target.value) : 0, grid: ticks.map((t) => ({ y: py(t), text: tickFmt(t) })) };
  })();

  const rowName = (r: Row) => (r.kind === 'today' ? todayLabel : dateText.full(r.date));
  const tipRows = (r: Row) =>
    r.kind === 'future'
      ? [
          { name: forecastLabel, value: fmt(r.value), color },
          ...(ranged ? [{ name: rangeLabel, value: `${fmt(r.low)} to ${fmt(r.high)}`, color: `color-mix(in oklab, ${color} 35%, transparent)` }] : []),
          ...(compare && r.other !== undefined ? [{ name: compare.label, value: fmt(r.other), color: compareColor }] : []),
        ]
      : [{ name: historyLabel, value: fmt(r.value), color }];

  const on = active >= 0 && active < N;
  const row = on ? rows[active] : null;

  const at = (event: PointerEvent<SVGSVGElement>) => {
    if (!lines) return;
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
    if (x < lines.left - 4 || x > w - RIGHT + 4) return;
    setActive(Math.min(N - 1, Math.max(0, Math.floor((x - lines.left) / lines.bw))));
  };

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
    let next = active;
    if (event.key === 'ArrowRight') next = active < 0 ? 0 : Math.min(N - 1, active + rtl);
    else if (event.key === 'ArrowLeft') next = active < 0 ? N - 1 : Math.max(0, active - rtl);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = N - 1;
    else if (event.key === 'Escape') next = -1;
    else return;
    event.preventDefault();
    setActive(next);
  };

  useEffect(() => {
    if (active < 0) return;
    const off = (event: globalThis.PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setActive(-1);
    };
    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, [active]);

  const vars = { '--pk-fc-color': color, '--pk-fc-more': compareColor } as CSSProperties;

  return (
    <div ref={root} data-slot="forecast-chart" className={[S.root, className].filter(Boolean).join(' ')} style={vars}>
      <div className={S.frame} style={{ height: w ? undefined : H }}>
        {lines && w > 0 && (
          <>
            <svg
              role="img"
              aria-label={label}
              aria-describedby={`${uid}-table`}
              tabIndex={0}
              width={w}
              height={H}
              viewBox={`0 0 ${w} ${H}`}
              className={S.svg}
              onPointerMove={at}
              onPointerDown={at}
              onPointerLeave={(event) => event.pointerType === 'mouse' && setActive(-1)}
              onKeyDown={onKeyDown}
              onBlur={() => setActive(-1)}
            >
              {lines.grid.map((t) => (
                <g key={t.y}>
                  <line x1={lines.left} x2={w - RIGHT} y1={t.y} y2={t.y} stroke="color-mix(in oklab, var(--foreground) 10%, transparent)" strokeWidth={1} />
                  <text className={S.tick} x={lines.left - 8} y={t.y} textAnchor="end" dominantBaseline="middle">
                    {t.text}
                  </text>
                </g>
              ))}
              {lines.axis.map((a) => (
                <text key={a.i} className={S.tick} x={a.x} y={H - 8} textAnchor="middle" fontWeight={a.today ? 600 : 400}>
                  {a.text}
                </text>
              ))}
              {lines.band && <path d={lines.band} fill={`color-mix(in oklab, ${color} 16%, transparent)`} />}
              {target && (
                <g>
                  <line x1={lines.left} x2={w - RIGHT} y1={lines.goal} y2={lines.goal} stroke="color-mix(in oklab, var(--foreground) 45%, transparent)" strokeWidth={1.5} />
                  <text className={S.mark} x={lines.left + 4} y={lines.goal - 8} style={{ fill: 'var(--foreground)' }}>
                    {`${target.label} ${fmt(target.value)}`}
                  </text>
                </g>
              )}
              {T >= 0 && <line x1={lines.px(T)} x2={lines.px(T)} y1={12} y2={lines.bottom} stroke="color-mix(in oklab, var(--foreground) 35%, transparent)" strokeWidth={1} strokeDasharray="2 4" />}
              {lines.past && <path d={lines.past} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />}
              {lines.fore && <path d={lines.fore} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="7 6" />}
              {lines.more && <path d={lines.more} fill="none" stroke={compareColor} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="7 6" />}
              {T >= 0 && <circle cx={lines.px(T)} cy={lines.py(rows[T].value)} r={5} fill={color} stroke="var(--background)" strokeWidth={2} />}
              {lines.pins.map((p) => (
                <g key={p.text + p.x}>
                  <circle cx={p.x} cy={p.y} r={5} fill="var(--background)" stroke={p.color} strokeWidth={2.5} />
                  <text className={S.mark} x={p.x} y={p.ly} textAnchor="middle" style={{ fill: p.color }}>
                    {p.text}
                  </text>
                </g>
              ))}
              {on && row && (
                <g pointerEvents="none">
                  <line x1={lines.px(active)} x2={lines.px(active)} y1={12} y2={lines.bottom} stroke="color-mix(in oklab, var(--foreground) 28%, transparent)" strokeWidth={1} strokeDasharray="3 3" />
                  <circle cx={lines.px(active)} cy={lines.py(row.value)} r={4.5} fill={color} stroke="var(--background)" strokeWidth={2} />
                </g>
              )}
            </svg>
            <div
              aria-hidden="true"
              data-on={on}
              data-flip={on && lines.px(active) > w / 2}
              className={S.tip}
              style={{ left: on ? lines.px(active) : 0, top: '40%' }}
            >
              {row && (
                <>
                  <div className={S.tipHead}>{rowName(row)}</div>
                  {tipRows(row).map((r) => (
                    <div key={r.name} className={S.tipRow}>
                      <span className={S.dot} style={{ background: r.color }} />
                      <span className={S.tipName}>{r.name}</span>
                      <span className={S.tipValue}>{r.value}</span>
                    </div>
                  ))}
                </>
              )}
            </div>
          </>
        )}
      </div>
      <ul className={S.legend}>
        <li className={S.legendItem}>
          <span className={S.key} data-k="solid" aria-hidden="true" />
          {historyLabel}
        </li>
        <li className={S.legendItem}>
          <span className={S.key} data-k="dash" aria-hidden="true" />
          {forecastLabel}
        </li>
        {ranged && (
          <li className={S.legendItem}>
            <span className={S.key} data-k="band" aria-hidden="true" />
            {rangeLabel}
          </li>
        )}
        {compare && (
          <li className={S.legendItem}>
            <span className={S.key} data-k="more" aria-hidden="true" />
            {compare.label}
          </li>
        )}
      </ul>
      <div role="status" aria-live="polite" className={S.sr}>
        {row ? `${rowName(row)}: ${tipRows(row).map((r) => `${r.name} ${r.value}`).join(', ')}` : ''}
      </div>
      <table id={`${uid}-table`} className={S.sr}>
        <caption>{target ? `${label}. ${target.label}: ${fmt(target.value)}` : label}</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">{historyLabel}</th>
            <th scope="col">{forecastLabel}</th>
            {ranged && <th scope="col">{rangeLabel}</th>}
            {compare && <th scope="col">{compare.label}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.date}>
              <th scope="row">{rowName(r)}</th>
              <td>{r.kind !== 'future' ? fmt(r.value) : ''}</td>
              <td>{r.kind === 'future' ? fmt(r.value) : ''}</td>
              {ranged && <td>{r.kind === 'future' ? `${fmt(r.low)} to ${fmt(r.high)}` : ''}</td>}
              {compare && <td>{r.kind === 'future' && r.other !== undefined ? fmt(r.other) : ''}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
